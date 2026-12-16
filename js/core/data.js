// Lädt alle Grammatikdaten. Pfade sind relativ zur Seite (GitHub Pages liegt in einem Unterordner).

export const DATA_FILES = {
  paradigms: 'data/verbs/paradigms.json',
  verbs: 'data/verbs/verbs.json',
  declensions: 'data/nouns/declensions.json',
  nouns: 'data/nouns/nouns.json',
  adjectives: 'data/adjectives/adjectives.json',
  pronouns: 'data/pronouns/pronouns.json',
  vocabulary: 'data/vocabulary/words.json',
  sentences: 'data/exercises/sentences.json',
  topics: 'data/grammar/topics.json',
  pdfs: 'data/exercises/pdfs.json',
  // Zusätzliche Übungswörter, erzeugt von tools/derive_practice_words.mjs.
  nounsExtra: 'data/nouns/nouns-extra.json',
  verbsExtra: 'data/verbs/verbs-extra.json',
  adjectivesExtra: 'data/adjectives/adjectives-extra.json'
};

export async function loadData(readJson = fetchJson) {
  const entries = await Promise.all(
    Object.entries(DATA_FILES).map(async ([key, path]) => [key, await readJson(path)])
  );
  return Object.fromEntries(entries);
}

async function fetchJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.json();
}

export const byId = (list, id) => list.find((entry) => entry.id === id);

/**
 * Die Daten für Übungen und Spiele: mit dem Wortschatz „gross“ kommen die Zusatzwörter dazu.
 * baseNouns bleiben die ausgewählten – für Aufgaben, bei denen die Bedeutung zusammenpassen muss.
 */
export function practiceData(data, settings) {
  if (settings.wordset !== 'gross') return data;
  return {
    ...data,
    baseNouns: data.nouns,
    nouns: [...data.nouns, ...data.nounsExtra],
    verbs: [...data.verbs, ...data.verbsExtra],
    adjectives: [...data.adjectives, ...data.adjectivesExtra]
  };
}
