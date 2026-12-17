// Lektionspakete: eine Wörterliste, die ganz in der Adresse steckt. Kein Server, keine Konten.
import { loadDictionary } from '../grammar/dictionary.js';
import { buildLexicon } from '../grammar/lexicon.js';
import { loadBigLexicon } from '../grammar/big-lexicon.js';

export const MAX_WORDS = 200;
const MAX_TEXT = 80;

const clean = (text) => text.normalize('NFD').replace(/[̄̆]/g, '').normalize('NFC').replace(/\s+/g, ' ').trim();

/**
 * „porta“, „rex, amare“ oder „porta = die Tür“ (eigene Bedeutung, darf Kommas und Strichpunkte enthalten).
 * Ergibt [{ word, de }]; jedes Wort nur einmal.
 */
export function parseList(text) {
  const items = [];
  const seen = new Set();
  const add = (word, de = '') => {
    const key = clean(word).toLowerCase().slice(0, MAX_TEXT);
    if (!key || seen.has(key) || items.length >= MAX_WORDS) return;
    seen.add(key);
    items.push({ word: key, de: de.trim().slice(0, MAX_TEXT) });
  };
  for (const line of String(text).split('\n')) {
    const equals = line.indexOf('=');
    if (equals >= 0) add(line.slice(0, equals), line.slice(equals + 1));
    else line.split(/[,;]/).forEach((word) => add(word));
  }
  return items;
}

export const listText = (items) => items.map(({ word, de }) => (de ? `${word} = ${de}` : word)).join('\n');

/** Teil der Adresse hinter „?“. */
export function lessonQuery({ name, items }) {
  const query = new URLSearchParams();
  query.set('n', name);
  query.set('w', items.map(({ word, de }) => (de ? `${word}=${de.replace(/;/g, ',')}` : word)).join(';'));
  return query.toString();
}

export const lessonHref = (lesson) => `#/woerter/lektion?${lessonQuery(lesson)}`;

/** Aus der Adresse; null, wenn dort keine Lektion steht. */
export function lessonFromQuery(query) {
  const words = query.get('w');
  if (!words) return null;
  const items = parseList(words.split(';').join('\n'));
  return items.length ? { name: (query.get('n') ?? '').trim().slice(0, MAX_TEXT) || 'Lektion', items } : null;
}

const firstToken = (la) => la.split(/[\s,;:(]+/)[0];

/** Grundformen, unter denen man ein Wort eintragen kann. */
function headsOf(entry) {
  const pp = entry.lexeme?.pp ?? [];
  const isVerb = entry.kind === 'Verb' || entry.k === 'Verb' || entry.lexeme?.type === 'verb';
  return [firstToken(entry.la), pp[0], isVerb ? pp[1] : null].filter(Boolean).map((head) => clean(head).toLowerCase());
}

/**
 * Sucht die Wörter einer Liste in den Verzeichnissen. sources sind Listen von Einträgen,
 * die frühere gewinnt. Ergebnis je Wort: { word, la, de, kind, id, head, entry }.
 */
export function resolveWords(items, ...sources) {
  const wanted = new Set(items.map((item) => item.word));
  const found = new Map();
  for (const source of sources) {
    for (const entry of source) {
      for (const head of headsOf(entry)) {
        if (wanted.has(head) && !found.has(head)) found.set(head, entry);
      }
    }
  }
  return items.map(({ word, de }) => {
    const entry = found.get(word) ?? null;
    const pp = entry?.lexeme?.pp;
    return {
      word,
      entry,
      la: entry?.la ?? word,
      de: de || entry?.de || '',
      kind: entry?.kind ?? entry?.k ?? '',
      // Feste Kennung für den Karteikasten; die Nummern des großen Verzeichnisses ändern sich.
      id: entry && !entry.big ? entry.word ?? entry.id : `w:${word}`,
      // So heißt das Wort in den Übungsdaten: Infinitiv beim Verb, sonst der Nominativ.
      head: clean((entry?.kind === 'Verb' ? pp?.[1] : pp?.[0]) || word).toLowerCase()
    };
  });
}

let lexicon = null;

/** Wie resolveWords, lädt dafür die Verzeichnisse: das große nur, wenn ein Wort sonst fehlt. */
export async function resolveList(data, items) {
  lexicon ??= buildLexicon(data, await loadDictionary());
  const own = resolveWords(items, lexicon);
  if (own.every((word) => word.entry)) return own;
  try {
    const big = await loadBigLexicon();
    return resolveWords(items, lexicon, big.entries);
  } catch (error) {
    console.warn(error);
    return own;
  }
}

/** Karten aus den Wörtern mit Bedeutung; die übrigen getrennt nach Ursache. */
export function lessonCards(words) {
  return {
    cards: words.filter((w) => w.de).map((w) => ({ id: w.id, la: w.la, de: w.de, k: w.kind })),
    unknown: words.filter((w) => !w.entry && !w.de).map((w) => w.word),
    untranslated: words.filter((w) => w.entry && !w.de).map((w) => w.word)
  };
}
