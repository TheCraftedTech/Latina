// Participium coniunctum und Ablativus absolutus mit festen Sätzen (data/exercises/participial.json).
import { choice, fixedChoice, assignment, connection, cloze } from '../helpers.js';

export const KINDS = { pc: 'Participium coniunctum', abl: 'Ablativus absolutus' };
const TIMES = { gleich: 'gleichzeitig', vor: 'vorzeitig' };

const sentences = (ctx) => ctx.data.participial.sentences;
const wordsOf = (sentence) => sentence.la.replace(/\.$/, '').split(' ');

function reason(sentence) {
  const { kind, participle, bezug } = sentence;
  return kind === 'abl'
    ? `„${bezug}“ und „${participle}“ stehen beide im Ablativ, und „${bezug}“ hat im Satz sonst keine Aufgabe: Ablativus absolutus. ${sentence.de}`
    : `„${participle}“ gehört zu „${bezug}“, das im Satz selbst gebraucht wird: Participium coniunctum. ${sentence.de}`;
}

const timeReason = (sentence) =>
  `${sentence.time === 'vor' ? 'Partizip Perfekt (PPP): vorzeitig.' : 'Partizip Präsens (PPA): gleichzeitig.'} ${sentence.de}`;

export const constructions = {
  mc(ctx) {
    const variant = ctx.rng.pick(['kind', 'kind', 'translate', 'translate', 'time', 'bezug']);
    const sentence = ctx.rng.pick(sentences(ctx));
    const latin = sentence.la;
    if (variant === 'kind') {
      return fixedChoice({
        prompt: 'Welche Konstruktion ist das?',
        latin,
        options: Object.values(KINDS),
        correct: KINDS[sentence.kind],
        explanation: reason(sentence)
      });
    }
    if (variant === 'translate') {
      return choice(ctx, {
        prompt: 'Welche Übersetzung stimmt?',
        latin,
        correct: sentence.de,
        distractors: sentence.wrong,
        size: 3,
        explanation: reason(sentence)
      });
    }
    if (variant === 'time') {
      return fixedChoice({
        prompt: `Geschieht „${sentence.participle}“ gleichzeitig mit dem Hauptsatz oder vorher?`,
        latin,
        options: Object.values(TIMES),
        correct: TIMES[sentence.time],
        explanation: timeReason(sentence)
      });
    }
    return fixedChoice({
      prompt: `Auf welches Wort bezieht sich „${sentence.participle}“?`,
      latin,
      options: wordsOf(sentence).filter((w) => w !== sentence.participle),
      correct: sentence.bezug,
      explanation: reason(sentence)
    });
  },
  cloze(ctx) {
    const sentence = ctx.rng.pick(sentences(ctx));
    const words = wordsOf(sentence);
    const index = words.indexOf(sentence.participle);
    const before = words.slice(0, index).join(' ');
    const after = words.slice(index + 1).join(' ');
    return cloze(ctx, {
      prompt: `Setze die passende Form des Partizips ein. „${sentence.de}“`,
      before: before ? `${before} ` : '',
      after: `${after ? ` ${after}` : ''}.`,
      answer: sentence.participle,
      distractors: sentence.forms,
      size: sentence.forms.length + 1,
      explanation: reason(sentence)
    });
  },
  assign(ctx) {
    const chosen = ctx.rng.sample(sentences(ctx), 4);
    return assignment(ctx, {
      prompt: 'Wie übersetzt man die Konstruktion? Lege die Nebensätze auf die lateinischen Sätze.',
      slots: chosen.map((s) => ({ label: s.la, latinLabel: true, answer: s.phrase })),
      explanation: 'PPP: vorzeitig (nachdem, weil …). PPA: gleichzeitig (während, obwohl …).'
    });
  },
  connect(ctx) {
    return connection(ctx, {
      prompt: 'Verbinde jeden Satz mit seiner Übersetzung.',
      leftLatin: true,
      size: 4,
      pairs: sentences(ctx).map((s) => ({ left: s.la, right: s.de })),
      explanation: 'Prüfe zuerst, worauf sich das Partizip bezieht, dann das Zeitverhältnis.'
    });
  }
};
