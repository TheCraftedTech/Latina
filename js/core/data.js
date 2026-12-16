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
  pdfs: 'data/exercises/pdfs.json'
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
