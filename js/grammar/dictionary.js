// Das große Wörterbuch (data/dictionary/words.json): Stammformen und Bedeutungen.
// Die Formen dazu bildet js/grammar/morph; tools/verify_morphology.mjs prüft sie gegen die Quelle.

import { fullHeadword } from './headword.js';
import { MACRONS } from '../core/macrons.js';

export const DICTIONARY_PATH = 'data/dictionary/words.json';

let loading = null;

/** Die Grundform mit Längenzeichen: die Stammformen der Reihe nach durch die markierten ersetzen. */
export function markedHeadword(entry) {
  // Verben stehen mit dem Infinitiv zuerst.
  const order = entry.k === 'Verb' ? [1, 0, 2, 3] : [0, 1, 2];
  let rest = fullHeadword(entry);
  let done = '';
  for (const i of order) {
    const plain = entry.pp[i];
    const at = plain ? rest.indexOf(plain) : -1;
    if (at < 0) continue;
    done += rest.slice(0, at) + entry.mpp[i];
    rest = rest.slice(at + plain.length);
  }
  return done + rest;
}

/** Lädt das Wörterbuch erst, wenn es gebraucht wird, und nur einmal. */
export function loadDictionary() {
  loading ??= fetch(DICTIONARY_PATH)
    .then((response) => {
      if (!response.ok) throw new Error(`${DICTIONARY_PATH}: HTTP ${response.status}`);
      return response.json();
    })
    .then((dictionary) => ({
      ...dictionary,
      entries: dictionary.entries.map((e) => ({ ...e, la: MACRONS && e.mpp ? markedHeadword(e) : fullHeadword(e) }))
    }))
    .catch((error) => {
      loading = null;
      throw error;
    });
  return loading;
}
