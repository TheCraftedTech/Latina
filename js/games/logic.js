// Spielregeln ohne DOM.
import { byId, practiceData } from '../core/data.js';
import { conjugate, germanForm, infinitive, isIrregular } from '../grammar/verbs.js';
import { decline, CASE_IDS, NUMBER_IDS } from '../grammar/nouns.js';
import { uniqueBy } from '../exercises/helpers.js';
import { DECLENSION_TYPES } from '../exercises/generators/nominal.js';
import { vocabularyCards, sameMeaning } from '../exercises/generators/vocabulary.js';

/** Nomen der gewählten Deklinationen; bei einer Lektion deren Nomen. */
function nounPool(data, types) {
  const pool = data.focus?.nouns ?? data.nouns;
  const nouns = pool.filter((n) => types.includes(n.type));
  return nouns.length ? nouns : pool;
}

export const PAIR_KINDS = [
  { value: 'vokabeln', label: 'Vokabeln' },
  { value: 'verben', label: 'Verbformen' },
  { value: 'pronomen', label: 'Pronomen' },
  { value: 'praepositionen', label: 'Präpositionen' }
];

const PRONOUN_PAIRS = [
  ['ego', 'ich'], ['tu', 'du'], ['mihi', 'mir'], ['tibi', 'dir'],
  ['mei', 'meiner'], ['tui', 'deiner'], ['mecum', 'mit mir'], ['tecum', 'mit dir'],
  ['nobiscum', 'mit uns'], ['vobiscum', 'mit euch']
];

// Nur Bedeutungen, die sich nicht überschneiden.
const PREPOSITION_IDS = ['ad', 'per', 'post', 'contra', 'propter', 'cum', 'sine', 'e / ex', 'sub', 'inter'];

/** Paare für „Paare finden“: beide Seiten sind jeweils eindeutig. */
export function memoryPairs(kind, all, settings, rng, count = 6) {
  const data = practiceData(all, settings);
  let pairs;
  if (kind === 'vokabeln') {
    const chosen = [];
    for (const card of rng.shuffle(vocabularyCards(data, settings))) {
      if (chosen.length >= count) break;
      if (!chosen.some((other) => other.latin === card.la || sameMeaning(other.german, card.de))) {
        chosen.push({ latin: card.la, german: card.de });
      }
    }
    return chosen;
  }
  if (kind === 'pronomen') {
    pairs = PRONOUN_PAIRS.map(([latin, german]) => ({ latin, german }));
  } else if (kind === 'praepositionen') {
    pairs = data.vocabulary.prepositions
      .filter((p) => PREPOSITION_IDS.includes(p.la))
      .map((p) => ({ latin: p.la, german: p.la === 'sub' ? 'unter' : p.de }));
  } else {
    pairs = rng.shuffle((data.focus?.verbs ?? data.verbs.filter((v) => !isIrregular(v)))).map((verb) => {
      const tense = rng.pick(settings.tenses);
      const index = rng.int(6);
      return { latin: conjugate(verb, data.paradigms, tense)[index].text, german: germanForm(verb, tense, index) };
    });
  }
  return uniqueBy(uniqueBy(rng.shuffle(pairs), (p) => p.latin), (p) => p.german).slice(0, count);
}

/** Formenwürfel: eine Aufgabe samt Lösung. */
export function rollForm(mode, all, settings, rng) {
  const data = practiceData(all, settings);
  if (mode === 'nomen') {
    const types = settings.declensions.flatMap((id) => DECLENSION_TYPES[id] ?? []);
    const noun = rng.pick(nounPool(data, types));
    const caseIndex = rng.int(5);
    const number = rng.pick(NUMBER_IDS);
    const forms = decline(noun, data.declensions);
    return {
      word: `${noun.nom}, ${forms.sg[1].text}`,
      meaning: noun.de,
      dice: [data.declensions.cases.find((c) => c.id === CASE_IDS[caseIndex]).name, number === 'sg' ? 'Singular' : 'Plural'],
      form: forms[number][caseIndex],
      german: null
    };
  }
  const verb = rng.pick([...(data.focus?.verbs ?? data.verbs.filter((v) => !isIrregular(v))), byId(data.verbs, 'esse')]);
  const tense = rng.pick(settings.tenses);
  const index = rng.int(6);
  return {
    word: infinitive(verb, data.paradigms),
    meaning: verb.de.inf,
    dice: [data.paradigms.persons[index].name, data.paradigms.tenses.find((t) => t.id === tense).name],
    form: conjugate(verb, data.paradigms, tense)[index],
    german: germanForm(verb, tense, index)
  };
}

export const TUG_GOAL = 4;

/**
 * Tauziehen: Das Seil steht bei 0. Team 0 zieht nach links (negativ),
 * Team 1 nach rechts. Wer TUG_GOAL erreicht, gewinnt.
 */
export function tugMove(state, correct) {
  const direction = state.turn === 0 ? -1 : 1;
  const position = state.position + (correct ? direction : 0);
  const winner = position <= -TUG_GOAL ? 0 : position >= TUG_GOAL ? 1 : null;
  return { position, winner, turn: 1 - state.turn };
}
