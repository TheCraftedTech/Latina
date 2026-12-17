// Lädt alle Grammatikdaten. Pfade sind relativ zur Seite (GitHub Pages liegt in einem Unterordner).
import { MACRONS, bareDeep } from './macrons.js';

export const DATA_FILES = {
  paradigms: 'data/verbs/paradigms.json',
  verbs: 'data/verbs/verbs.json',
  deponents: 'data/verbs/deponents.json',
  declensions: 'data/nouns/declensions.json',
  nouns: 'data/nouns/nouns.json',
  adjectives: 'data/adjectives/adjectives.json',
  pronouns: 'data/pronouns/pronouns.json',
  vocabulary: 'data/vocabulary/words.json',
  sentences: 'data/exercises/sentences.json',
  aci: 'data/exercises/aci.json',
  relative: 'data/exercises/relative.json',
  participial: 'data/exercises/participial.json',
  questions: 'data/exercises/questions.json',
  topics: 'data/grammar/topics.json',
  irregular: 'data/grammar/irregular.json',
  pdfs: 'data/exercises/pdfs.json',
  // Zusätzliche Übungswörter, erzeugt von tools/derive_practice_words.mjs.
  nounsExtra: 'data/nouns/nouns-extra.json',
  verbsExtra: 'data/verbs/verbs-extra.json',
  adjectivesExtra: 'data/adjectives/adjectives-extra.json'
};

// Diese Wortdaten stehen mit Längenzeichen da; ist die Anzeige aus, werden sie beim Laden entfernt.
// Sätze und Erklärtexte bleiben, wie sie geschrieben sind.
const WORD_DATA = new Set([
  'paradigms', 'verbs', 'deponents', 'declensions', 'nouns', 'adjectives', 'pronouns', 'vocabulary', 'questions', 'irregular',
  'nounsExtra', 'verbsExtra', 'adjectivesExtra'
]);

export async function loadData(readJson = fetchJson) {
  const entries = await Promise.all(
    Object.entries(DATA_FILES).map(async ([key, path]) => {
      const value = await readJson(path);
      return [key, !MACRONS && WORD_DATA.has(key) ? bareDeep(value) : value];
    })
  );
  return Object.fromEntries(entries);
}

async function fetchJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.json();
}

export const byId = (list, id) => list.find((entry) => entry.id === id);

// So viele Wörter einer Art braucht eine Lektion, damit nur sie abgefragt werden.
export const LESSON_MINIMUM = { verbs: 2, nouns: 3, adjectives: 2 };

/**
 * Die Daten für Übungen und Spiele: mit dem Wortschatz „gross“ kommen die Zusatzwörter dazu.
 * baseNouns bleiben die ausgewählten – für Aufgaben, bei denen die Bedeutung zusammenpassen muss.
 * Ist eine Lektion eingestellt, stehen ihre Wörter in „focus“ (je Art, sonst null).
 */
export function practiceData(data, settings) {
  const large = settings.wordset === 'gross';
  const result = {
    ...data,
    baseNouns: data.nouns,
    nouns: large ? [...data.nouns, ...data.nounsExtra] : data.nouns,
    verbs: large ? [...data.verbs, ...data.verbsExtra] : data.verbs,
    adjectives: large ? [...data.adjectives, ...data.adjectivesExtra] : data.adjectives,
    focus: null
  };
  const words = settings.lesson?.words;
  if (!words?.length) return result;
  const wanted = new Set(words);
  result.focus = {};
  for (const [key, minimum] of Object.entries(LESSON_MINIMUM)) {
    // esse und posse haben eigene Aufgaben und zählen hier nicht mit.
    const chosen = [...data[key], ...data[`${key}Extra`]].filter((e) => wanted.has(e.id) && e.conjugation !== 'unregelmaessig');
    result.focus[key] = chosen.length >= minimum ? chosen : null;
    result[key] = [...result[key], ...chosen.filter((e) => !result[key].includes(e))];
  }
  return result;
}

/** Wie viele Wörter der Lektion in den Übungen vorkommen können. */
export function lessonCoverage(data, words) {
  const known = new Set(['verbs', 'nouns', 'adjectives'].flatMap((key) => [...data[key], ...data[`${key}Extra`]].map((e) => e.id)));
  return words.filter((word) => known.has(word)).length;
}
