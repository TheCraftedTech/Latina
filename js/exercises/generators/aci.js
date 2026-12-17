// Aufgaben zum AcI (Akkusativ mit Infinitiv) mit festen Sätzen aus data/exercises/aci.json.
import { choice, fixedChoice, assignment, connection, cloze } from '../helpers.js';

export const ROLE_NAMES = {
  subj: 'Subjekt des Hauptsatzes',
  praed: 'Prädikat des Hauptsatzes',
  akk: 'Subjektsakkusativ',
  inf: 'Infinitiv',
  praedn: 'Prädikatsnomen',
  obj: 'Akkusativobjekt',
  adv: 'Adverbiale'
};

const TIMES = { vor: 'vorzeitig', gleich: 'gleichzeitig', nach: 'nachzeitig' };
const TIME_REASONS = {
  vor: 'Infinitiv Perfekt (-isse): vorzeitig.',
  gleich: 'Infinitiv Präsens: gleichzeitig.',
  nach: 'Infinitiv Futur (-urum esse): nachzeitig.'
};

const sentences = (ctx) => ctx.data.aci.sentences;
export const latinOf = (sentence) => `${sentence.parts.map((p) => p.text).join(' ')}.`;
const part = (sentence, role) => sentence.parts.find((p) => p.role === role).text;
const solution = (sentence) =>
  `AcI: ${part(sentence, 'akk')} (Subjektsakkusativ) + ${part(sentence, 'inf')} (Infinitiv). ${sentence.de}`;

export const aci = {
  mc(ctx) {
    const variant = ctx.rng.pick(['akk', 'inf', 'translate', 'translate', 'time']);
    const sentence = ctx.rng.pick(sentences(ctx));
    const latin = latinOf(sentence);
    if (variant === 'akk' || variant === 'inf') {
      return fixedChoice({
        prompt: variant === 'akk' ? 'Welches Wort ist der Subjektsakkusativ?' : 'Welches Wort ist der Infinitiv des AcI?',
        latin,
        options: sentence.parts.map((p) => p.text),
        correct: part(sentence, variant),
        explanation: solution(sentence)
      });
    }
    if (variant === 'translate') {
      return choice(ctx, {
        prompt: 'Welche Übersetzung stimmt?',
        latin,
        correct: sentence.de,
        distractors: sentence.wrong,
        size: 3,
        explanation: solution(sentence)
      });
    }
    return fixedChoice({
      prompt: `Wann geschieht „${part(sentence, 'inf')}“, vom Hauptsatz aus gesehen?`,
      latin,
      options: Object.values(TIMES),
      correct: TIMES[sentence.time],
      explanation: `${TIME_REASONS[sentence.time]} ${sentence.de}`
    });
  },
  cloze(ctx) {
    const sentence = ctx.rng.pick(sentences(ctx));
    const role = ctx.rng.pick(['akk', 'inf']);
    const index = sentence.parts.findIndex((p) => p.role === role);
    const text = (parts) => parts.map((p) => p.text).join(' ');
    const before = text(sentence.parts.slice(0, index));
    const after = text(sentence.parts.slice(index + 1));
    return cloze(ctx, {
      prompt: `${role === 'akk' ? 'Ergänze den Subjektsakkusativ.' : 'Ergänze den Infinitiv.'} „${sentence.de}“`,
      before: before ? `${before} ` : '',
      after: `${after ? ` ${after}` : ''}.`,
      answer: sentence.parts[index].text,
      distractors: sentence[role],
      size: sentence[role].length + 1,
      explanation: solution(sentence)
    });
  },
  assign(ctx) {
    const sentence = ctx.rng.pick(sentences(ctx));
    return assignment(ctx, {
      prompt: `Bestimme die Satzteile: ${latinOf(sentence)}`,
      slots: sentence.parts.map((p) => ({ label: p.text, latinLabel: true, answer: ROLE_NAMES[p.role] })),
      explanation: solution(sentence)
    });
  },
  connect(ctx) {
    return connection(ctx, {
      prompt: 'Verbinde jeden Satz mit seiner Übersetzung.',
      leftLatin: true,
      size: 4,
      pairs: sentences(ctx).map((s) => ({ left: latinOf(s), right: s.de })),
      explanation: 'Den AcI übersetzt man mit einem „dass“-Satz: Der Akkusativ wird zum Subjekt.'
    });
  }
};
