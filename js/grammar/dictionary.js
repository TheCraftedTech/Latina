// Das große Wörterbuch (data/dictionary/words.json): Stammformen und Bedeutungen.
// Die Formen dazu bildet js/grammar/morph; tools/verify_morphology.mjs prüft sie gegen die Quelle.

import { fullHeadword } from './headword.js';

export const DICTIONARY_PATH = 'data/dictionary/words.json';

let loading = null;

/** Lädt das Wörterbuch erst, wenn es gebraucht wird, und nur einmal. */
export function loadDictionary() {
  loading ??= fetch(DICTIONARY_PATH)
    .then((response) => {
      if (!response.ok) throw new Error(`${DICTIONARY_PATH}: HTTP ${response.status}`);
      return response.json();
    })
    .then((dictionary) => ({ ...dictionary, entries: dictionary.entries.map((e) => ({ ...e, la: fullHeadword(e) })) }))
    .catch((error) => {
      loading = null;
      throw error;
    });
  return loading;
}
