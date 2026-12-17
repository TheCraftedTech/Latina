// Vokabelaufgaben: mit den Wörtern der aktiven Lektion, sonst mit dem Übungswortschatz.
import { principalParts } from '../../grammar/verbs.js';
import { decline, declineAdjective } from '../../grammar/nouns.js';
import { choice, assignment, connection, uniqueBy } from '../helpers.js';
import { shown } from '../../core/macrons.js';

// Mit weniger Wörtern gäbe es keine vier Antworten zur Auswahl.
export const MINIMUM_CARDS = 4;

/** Zwei Bedeutungen überschneiden sich, wenn eine ihrer Angaben gleich ist (Artikel zählen nicht). */
export function sameMeaning(a, b) {
  const parts = (text) =>
    text
      .toLowerCase()
      .split(/[,;/]/)
      .map((part) => part.replace(/^\s*(der|die|das|ein|eine)\s+/, '').trim())
      .filter(Boolean);
  const other = new Set(parts(b));
  return parts(a).some((part) => other.has(part));
}

/** Die Übungswörter als Karten. */
function practiceCards(data) {
  return [
    ...data.verbs.map((verb) => ({ la: principalParts(verb, data.paradigms), de: verb.de.inf })),
    ...data.nouns.map((noun) => ({
      la: `${noun.nom}, ${decline(noun, data.declensions).sg[1].text} ${noun.gender}.`,
      de: noun.de
    })),
    ...data.adjectives.map((adjective) => {
      const forms = declineAdjective(adjective, data.declensions);
      return { la: ['m', 'f', 'n'].map((g) => forms[g].sg[0].text).join(', '), de: adjective.de };
    })
  ];
}

const cache = new WeakMap();

/** Karten der Lektion, wenn sie genug hat; sonst die Übungswörter. */
export function vocabularyCards(data, settings) {
  const lesson = settings.lesson?.cards ?? [];
  // Gespeicherte Lektionskarten können noch Längenzeichen tragen.
  if (lesson.length >= MINIMUM_CARDS) return lesson.map((card) => ({ ...card, la: shown(card.la) }));
  if (!cache.has(data.verbs)) cache.set(data.verbs, practiceCards(data));
  return cache.get(data.verbs);
}

const cards = (ctx) => vocabularyCards(ctx.data, ctx.settings);
/** Nur Karten, deren beide Seiten in der Auswahl eindeutig sind. */
const distinct = (ctx, count) => {
  const chosen = [];
  for (const card of ctx.rng.shuffle(cards(ctx))) {
    if (chosen.length >= count) break;
    if (!chosen.some((other) => other.la === card.la || sameMeaning(other.de, card.de))) chosen.push(card);
  }
  return chosen;
};

export const vocabulary = {
  mc(ctx) {
    const pool = uniqueBy(cards(ctx), (card) => card.la);
    const card = ctx.rng.pick(pool);
    const others = pool.filter((other) => other !== card && !sameMeaning(other.de, card.de));
    const explanation = `${card.la}: ${card.de}`;
    if (ctx.rng.next() < 0.5) {
      return choice(ctx, {
        prompt: 'Was bedeutet dieses Wort?',
        latin: card.la,
        correct: card.de,
        distractors: others.map((other) => other.de),
        explanation
      });
    }
    return choice(ctx, {
      prompt: `Welches Wort heißt „${card.de}“?`,
      correct: card.la,
      distractors: others.map((other) => other.la),
      explanation
    });
  },
  assign(ctx) {
    const chosen = distinct(ctx, 5);
    return assignment(ctx, {
      prompt: 'Lege jede Bedeutung zu ihrem Wort.',
      slots: chosen.map((card) => ({ label: card.la, latinLabel: true, answer: card.de })),
      explanation: chosen.map((card) => `${card.la}: ${card.de}`).join(' · ')
    });
  },
  connect(ctx) {
    const chosen = distinct(ctx, 5);
    return connection(ctx, {
      prompt: 'Verbinde jedes Wort mit seiner Bedeutung.',
      leftLatin: true,
      pairs: chosen.map((card) => ({ left: card.la, right: card.de })),
      explanation: chosen.map((card) => `${card.la}: ${card.de}`).join(' · ')
    });
  }
};
