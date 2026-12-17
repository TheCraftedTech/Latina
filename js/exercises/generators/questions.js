// Fragewörter: quis, quid und ihre Formen, dazu ubi, unde, cur und die anderen.
import { pronounTables } from '../../grammar/tables.js';
import { choice, assignment, connection, cloze } from '../helpers.js';
import { bare } from '../../core/macrons.js';

const capital = (text) => text[0].toUpperCase() + text.slice(1);

function gap(ctx) {
  const sentence = ctx.rng.pick(ctx.data.questions.sentences);
  const word = ctx.data.questions.words.find((w) => bare(w.la) === bare(sentence.answer.toLowerCase()));
  return { sentence, explanation: `${sentence.answer} = ${word.de}: ${sentence.de}` };
}

const allWords = (ctx) => ctx.data.questions.words.map((w) => capital(w.la));

export const fragen = {
  mc(ctx) {
    if (ctx.rng.next() < 0.55) {
      const { sentence, explanation } = gap(ctx);
      return choice(ctx, {
        prompt: 'Welches Fragewort passt? Die Antwort verrät es.',
        latin: `___ ${sentence.after}`,
        correct: sentence.answer,
        distractors: allWords(ctx),
        explanation
      });
    }
    const word = ctx.rng.pick(ctx.data.questions.words);
    const toLatin = ctx.rng.next() < 0.5;
    return choice(ctx, {
      prompt: toLatin ? `Welches Fragewort heißt „${word.de}“?` : 'Was bedeutet dieses Fragewort?',
      latin: toLatin ? undefined : word.la,
      correct: toLatin ? word.la : word.de,
      distractors: ctx.data.questions.words.map((w) => (toLatin ? w.la : w.de)),
      explanation: `${word.la} = ${word.de}.`
    });
  },
  cloze(ctx) {
    const { sentence, explanation } = gap(ctx);
    return cloze(ctx, {
      prompt: 'Setze das passende Fragewort ein.',
      before: '',
      after: ` ${sentence.after}`,
      answer: sentence.answer,
      distractors: allWords(ctx),
      explanation
    });
  },
  assign(ctx) {
    const chosen = ctx.rng.sample(ctx.data.questions.words, 5);
    return assignment(ctx, {
      prompt: 'Lege jedes Fragewort auf seine Bedeutung.',
      tilesLatin: true,
      slots: chosen.map((w) => ({ label: `${w.de}?`, answer: w.la })),
      explanation: chosen.map((w) => `${w.la}: ${w.de}`).join(' · ')
    });
  },
  connect(ctx) {
    return connection(ctx, {
      prompt: 'Verbinde Fragewort und Bedeutung.',
      leftLatin: true,
      pairs: ctx.data.questions.words.map((w) => ({ left: w.la, right: `${w.de}?` })),
      explanation: 'quis, quid, cuius, cui, quem: Diese Formen gehören zusammen.'
    });
  },
  table: (ctx) => pronounTables(ctx.data, 'quis')[0]
};
