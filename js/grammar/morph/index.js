// Einstieg in die Formen-Maschine: ein Wort (Stammformen) hinein, alle Formen heraus.
import { conjugateVerb } from './verb.js';
import { declineNoun, declineAdjectiveForms, compare } from './nominal.js';

export { conjugateVerb, declineNoun, declineAdjectiveForms, compare };

// Pronomen mit Stammformen (meus, noster …) werden wie Adjektive dekliniert.
const TYPES = { Verb: 'verb', Nomen: 'noun', Adjektiv: 'adjective', Pronomen: 'adjective' };

/**
 * Wörterbucheintrag { k, pp, gender?, np?, fs?, pl? } oder eigene Eingabe
 * { type, pp, gender? } in alle Formen umsetzen.
 */
export function lexemeForms(entry) {
  const type = entry.type ?? TYPES[entry.k];
  if (type === 'verb') {
    const [p1, inf, perf, sup] = entry.pp;
    const result = conjugateVerb({ p1, inf, perf, sup }, { noPassive: Boolean(entry.np), futureStem: entry.fs });
    return { type, ...result };
  }
  if (type === 'noun') {
    const [nom, gen] = entry.pp;
    const proper = /^[A-Z]/.test(nom);
    return { type, table: declineNoun(nom, gen, (entry.gender ?? '').charAt(0), { proper }) };
  }
  if (type === 'adjective') {
    return { type, forms: declineAdjectiveForms(entry.pp), comparison: compare(entry.pp) };
  }
  throw new Error(`Für diese Wortart gibt es keine Formen: ${entry.k ?? entry.type}`);
}
