// Konjugation. Regelmäßige Formen entstehen aus Stamm + Vokal + Zeitzeichen + Endung,
// unregelmäßige stehen ausdrücklich in den Daten.

import { conjugateVerb } from './morph/verb.js';
import { bare, hasMarks } from '../core/macrons.js';

// Die drei Zeiten des Anfangsunterrichts; aus ihnen bestehen auch die festen Grammatiktabellen.
export const BASIC_TENSES = ['praesens', 'imperfekt', 'perfekt'];
export const TENSE_IDS = [...BASIC_TENSES, 'plusquamperfekt', 'futur1', 'futur2'];
export const SUBJUNCTIVE_TENSES = ['praesens', 'imperfekt', 'perfekt', 'plusquamperfekt'];

const IRREGULAR_ENDINGS = ['m', 's', 't', 'mus', 'tis', 'nt'];
const AUXILIARY = {
  haben: ['habe', 'hast', 'hat', 'haben', 'habt', 'haben'],
  sein: ['bin', 'bist', 'ist', 'sind', 'seid', 'sind']
};
const PRONOUNS = ['ich', 'du', 'er/sie/es', 'wir', 'ihr', 'sie'];

export const isIrregular = (verb) => verb.conjugation === 'unregelmaessig';
/** Deponentien (data/verbs/deponents.json) haben passive Formen mit aktiver Bedeutung. */
export const isDeponent = (verb) => verb.conjugation === 'deponens';

function makeForm(parts) {
  const segments = parts.filter(([text]) => text).map(([text, kind]) => ({ text, kind }));
  return { text: segments.map((s) => s.text).join(''), segments };
}

// „dare“ (und circumdare) hat ein kurzes a: damus, dabam – lang nur in „dās“ und „dā“.
const shortA = (verb) => verb.conjugation === 'a' && verb.stem.endsWith('d') && bare(verb.perfectStem).endsWith('ded');

const SEGMENT_KINDS = ['stem', 'vowel', 'sign', 'ending'];
const machine = new WeakMap();

/** Alle Formen aus der Formen-Maschine (für Futur, Plusquamperfekt, Passiv und Konjunktiv). */
function allForms(verb, paradigms) {
  let result = machine.get(verb);
  if (!result) {
    const first = (tense) => conjugate(verb, paradigms, tense)[0].text;
    result = conjugateVerb(
      isDeponent(verb)
        ? { p1: verb.p1, inf: infinitive(verb, paradigms), perf: verb.perf }
        : { p1: first('praesens'), inf: infinitive(verb, paradigms), perf: first('perfekt'), sup: verb.sup ?? '' }
    );
    machine.set(verb, result);
  }
  return result.forms;
}

/**
 * Liefert die sechs Formen (1. Sg. bis 3. Pl.) eines Verbs in einer Zeit; null, wenn es sie
 * nicht gibt (z. B. Passiv bei esse). mood: ind | sub, voice: act | pass.
 */
export function conjugate(verb, paradigms, tense = 'praesens', { mood = 'ind', voice = 'act' } = {}) {
  if (!TENSE_IDS.includes(tense)) throw new Error(`Unbekannte Zeit: ${tense}`);
  const deponent = isDeponent(verb);
  if (deponent && voice !== 'act') return null;
  if (deponent || mood !== 'ind' || voice !== 'act' || !BASIC_TENSES.includes(tense)) {
    const cells = allForms(verb, paradigms)[`${mood}.${voice}.${tense}`];
    if (!cells || cells.some((cell) => !cell)) return null;
    return cells.map((cell) => makeForm(cell.map((text, i) => [text, SEGMENT_KINDS[i]])));
  }
  const endings = paradigms.endings[tense];
  // Ob die Daten Längenzeichen führen, sieht man an der Endung -ō.
  const marked = hasMarks(paradigms.endings.praesens[0]);

  if (tense === 'perfekt') {
    // ire: vor „is“ verschmelzen die beiden i (ii, isti, iit).
    const contracted = (ending) => isIrregular(verb) && verb.perfectStem === 'i' && bare(ending).startsWith('is');
    return endings.map((ending) =>
      contracted(ending)
        ? makeForm([[marked ? ending.replace(/^i/, 'ī') : ending, 'ending']])
        : makeForm([[verb.perfectStem, 'stem'], [ending, 'ending']])
    );
  }

  if (isIrregular(verb)) {
    return verb.forms[tense].map((text, i) => {
      // eo, fero, volo, nolo, malo enden in der 1. Person auf -o.
      const ending = i === 0 && /[oō]$/.test(text) ? text.slice(-1) : IRREGULAR_ENDINGS[i];
      if (!text.endsWith(ending)) return makeForm([[text, 'stem']]);
      return makeForm([[text.slice(0, -ending.length), 'stem'], [ending, 'ending']]);
    });
  }

  const conjugation = paradigms.conjugations[verb.conjugation];
  if (!conjugation) throw new Error(`Unbekannte Konjugation: ${verb.conjugation}`);

  const vowel = (text, second) => (shortA(verb) && !second ? bare(text) : text);

  return endings.map((ending, i) => {
    if (tense === 'praesens') {
      return makeForm([[verb.stem, 'stem'], [vowel(conjugation.praesensVowels[i], i === 1), 'vowel'], [ending, 'ending']]);
    }
    return makeForm([
      [verb.stem, 'stem'],
      [vowel(conjugation.imperfektVowel), 'vowel'],
      // Vor -m, -t und -nt ist das a kurz.
      [marked && !['m', 't', 'nt'].includes(ending) ? 'bā' : 'ba', 'sign'],
      [ending, 'ending']
    ]);
  });
}

/** [Singular, Plural] oder null, wenn das Verb keinen Imperativ hat. */
export function imperative(verb, paradigms) {
  if (verb.imperative !== undefined) return verb.imperative;
  return paradigms.conjugations[verb.conjugation].imperative.map(
    (ending, plural) => verb.stem + (shortA(verb) && plural ? bare(ending) : ending)
  );
}

export function infinitive(verb, paradigms) {
  if (isIrregular(verb) || isDeponent(verb)) return verb.inf ?? verb.id;
  const ending = paradigms.conjugations[verb.conjugation].infinitive;
  return verb.stem + (shortA(verb) ? bare(ending) : ending);
}

/** Stammformen für die Anzeige, z. B. „amare, amo, amavi“. */
export function principalParts(verb, paradigms) {
  return [
    infinitive(verb, paradigms),
    conjugate(verb, paradigms, 'praesens')[0].text,
    conjugate(verb, paradigms, 'perfekt')[0].text
  ].join(', ');
}

const WERDEN = ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'];
const WURDEN = ['wurde', 'wurdest', 'wurde', 'wurden', 'wurdet', 'wurden'];
const PAST_AUXILIARY = {
  haben: ['hatte', 'hattest', 'hatte', 'hatten', 'hattet', 'hatten'],
  sein: ['war', 'warst', 'war', 'waren', 'wart', 'waren']
};
const REFLEXIVE = ['mich', 'dich', 'sich', 'uns', 'euch', 'sich'];

/** Deutsche Übersetzung einer Indikativform. Für den Konjunktiv gibt es keine eindeutige. */
export function germanForm(verb, tense, index, voice = 'act') {
  const de = verb.de;
  const pronoun = PRONOUNS[index];
  const say = (...words) => [pronoun, ...words].join(' ');
  if (voice === 'pass') {
    const participle = de.partizip;
    if (tense === 'praesens') return say(WERDEN[index], participle);
    if (tense === 'imperfekt') return say(WURDEN[index], participle);
    if (tense === 'perfekt') return say(AUXILIARY.sein[index], participle, 'worden');
    if (tense === 'plusquamperfekt') return say(PAST_AUXILIARY.sein[index], participle, 'worden');
    if (tense === 'futur1') return say(WERDEN[index], participle, 'werden');
    return say(WERDEN[index], participle, 'worden sein');
  }
  if (tense === 'praesens') return say(de.praesens[index]);
  if (tense === 'imperfekt') return say(de.praeteritum[index]);
  if (tense === 'perfekt') return say(AUXILIARY[de.aux][index], de.partizip);
  if (tense === 'plusquamperfekt') return say(PAST_AUXILIARY[de.aux][index], de.partizip);
  // „sich freuen“: das Rückwärtsfürwort gehört zur Person.
  const infinitiveDe = de.inf.replace(/^sich /, '');
  const reflexive = de.inf.startsWith('sich ') ? [REFLEXIVE[index]] : [];
  if (tense === 'futur1') return say(WERDEN[index], ...reflexive, infinitiveDe);
  return say(WERDEN[index], ...reflexive, de.partizip, de.aux);
}

/**
 * Alle Bestimmungen, die zu einer Form passen. Ohne Längenzeichen sind manche
 * Formen mehrdeutig (venit: Präsens oder Perfekt; legam: Futur oder Konjunktiv),
 * darum immer eine Liste.
 */
export function analyzeVerbForm(text, verb, paradigms) {
  const results = [];
  for (const mood of ['ind', 'sub']) {
    for (const voice of verb.passive ? ['act', 'pass'] : ['act']) {
      for (const tense of mood === 'sub' ? SUBJUNCTIVE_TENSES : TENSE_IDS) {
        conjugate(verb, paradigms, tense, { mood, voice })?.forEach((form, personIndex) => {
          if (form.text === text) results.push({ tense, personIndex, mood, voice });
        });
      }
    }
  }
  return results;
}
