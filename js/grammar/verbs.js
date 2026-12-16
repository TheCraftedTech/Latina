// Konjugation. Regelmäßige Formen entstehen aus Stamm + Vokal + Zeitzeichen + Endung,
// unregelmäßige stehen ausdrücklich in den Daten.

export const TENSE_IDS = ['praesens', 'imperfekt', 'perfekt'];

const IRREGULAR_ENDINGS = ['m', 's', 't', 'mus', 'tis', 'nt'];
const AUXILIARY = {
  haben: ['habe', 'hast', 'hat', 'haben', 'habt', 'haben'],
  sein: ['bin', 'bist', 'ist', 'sind', 'seid', 'sind']
};
const PRONOUNS = ['ich', 'du', 'er/sie/es', 'wir', 'ihr', 'sie'];

export const isIrregular = (verb) => verb.conjugation === 'unregelmaessig';

function makeForm(parts) {
  const segments = parts.filter(([text]) => text).map(([text, kind]) => ({ text, kind }));
  return { text: segments.map((s) => s.text).join(''), segments };
}

/** Liefert die sechs Formen (1. Sg. bis 3. Pl.) eines Verbs in einer Zeit. */
export function conjugate(verb, paradigms, tense = 'praesens') {
  if (!TENSE_IDS.includes(tense)) throw new Error(`Unbekannte Zeit: ${tense}`);
  const endings = paradigms.endings[tense];

  if (tense === 'perfekt') {
    return endings.map((ending) => makeForm([[verb.perfectStem, 'stem'], [ending, 'ending']]));
  }

  if (isIrregular(verb)) {
    return verb.forms[tense].map((text, i) => {
      const ending = IRREGULAR_ENDINGS[i];
      if (!text.endsWith(ending)) return makeForm([[text, 'stem']]);
      return makeForm([[text.slice(0, -ending.length), 'stem'], [ending, 'ending']]);
    });
  }

  const conjugation = paradigms.conjugations[verb.conjugation];
  if (!conjugation) throw new Error(`Unbekannte Konjugation: ${verb.conjugation}`);

  return endings.map((ending, i) => {
    if (tense === 'praesens') {
      return makeForm([[verb.stem, 'stem'], [conjugation.praesensVowels[i], 'vowel'], [ending, 'ending']]);
    }
    return makeForm([
      [verb.stem, 'stem'],
      [conjugation.imperfektVowel, 'vowel'],
      ['ba', 'sign'],
      [ending, 'ending']
    ]);
  });
}

/** [Singular, Plural] oder null, wenn das Verb keinen Imperativ hat. */
export function imperative(verb, paradigms) {
  if (verb.imperative !== undefined) return verb.imperative;
  return paradigms.conjugations[verb.conjugation].imperative.map((ending) => verb.stem + ending);
}

export function infinitive(verb, paradigms) {
  if (isIrregular(verb)) return verb.id;
  return verb.stem + paradigms.conjugations[verb.conjugation].infinitive;
}

/** Stammformen für die Anzeige, z. B. „amare, amo, amavi“. */
export function principalParts(verb, paradigms) {
  return [
    infinitive(verb, paradigms),
    conjugate(verb, paradigms, 'praesens')[0].text,
    conjugate(verb, paradigms, 'perfekt')[0].text
  ].join(', ');
}

export function germanForm(verb, tense, index) {
  const pronoun = PRONOUNS[index];
  if (tense === 'praesens') return `${pronoun} ${verb.de.praesens[index]}`;
  if (tense === 'imperfekt') return `${pronoun} ${verb.de.praeteritum[index]}`;
  return `${pronoun} ${AUXILIARY[verb.de.aux][index]} ${verb.de.partizip}`;
}

/**
 * Alle Bestimmungen, die zu einer Form passen. Ohne Längenzeichen sind manche
 * Formen mehrdeutig (venit: Präsens oder Perfekt), darum immer eine Liste.
 */
export function analyzeVerbForm(text, verb, paradigms) {
  const results = [];
  for (const tense of TENSE_IDS) {
    conjugate(verb, paradigms, tense).forEach((form, personIndex) => {
      if (form.text === text) results.push({ tense, personIndex });
    });
  }
  return results;
}
