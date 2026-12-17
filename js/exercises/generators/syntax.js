// Aufgaben zu Kasus, Präpositionen, Wortarten und Satzgliedern.
import { byId } from '../../core/data.js';
import { decline, NUMBER_IDS, CASE_IDS } from '../../grammar/nouns.js';
import { choice, fixedChoice, assignment, connection, cloze, unique } from '../helpers.js';
import { shown } from '../../core/macrons.js';

const cases = (ctx) => ctx.data.declensions.cases;
const roleName = (ctx, id) => ctx.data.sentences.roles.find((r) => r.id === id).name;
const prepositions = (ctx) => ctx.data.vocabulary.prepositions;
const CASE_LABEL = { akk: 'Akkusativ', abl: 'Ablativ', both: 'Akkusativ oder Ablativ' };

export const kasus = {
  mc(ctx) {
    const variant = ctx.rng.pick(['question', 'case', 'sentence', 'sentence']);
    const entry = ctx.rng.pick(cases(ctx));
    if (variant === 'question') {
      return fixedChoice({
        prompt: `Nach welchem Fall fragt man „${entry.question}“`,
        options: cases(ctx).map((c) => c.name),
        correct: entry.name,
        explanation: `${entry.name}: ${entry.question} Beispiel: ${entry.example.la} – ${entry.example.de}`
      });
    }
    if (variant === 'case') {
      return choice(ctx, {
        prompt: `Mit welcher Frage findest du den ${entry.name}?`,
        correct: entry.question,
        distractors: cases(ctx).map((c) => c.question),
        explanation: `${entry.name}: ${entry.question}`
      });
    }
    const sentence = ctx.rng.pick(ctx.data.sentences.sentences);
    const part = ctx.rng.pick(sentence.parts.filter((p) => p.case));
    const found = cases(ctx).find((c) => c.id === part.case);
    return fixedChoice({
      prompt: `In welchem Fall steht „${part.text}“?`,
      latin: sentence.la,
      highlight: part.text,
      options: cases(ctx).map((c) => c.name),
      correct: found.name,
      explanation: `${part.text} ist ${roleName(ctx, part.role)} im ${found.name}. ${sentence.de}`
    });
  },
  assign(ctx) {
    return assignment(ctx, {
      prompt: 'Lege jede Frage zu ihrem Fall.',
      slots: cases(ctx).map((c) => ({ label: c.name, answer: c.question })),
      explanation: 'Nominativ, Genitiv, Dativ, Akkusativ, Ablativ – jeder Fall hat seine Frage.'
    });
  },
  connect(ctx) {
    return connection(ctx, {
      prompt: 'Verbinde jeden Fall mit seiner Aufgabe.',
      pairs: cases(ctx).map((c) => ({ left: c.name, right: c.function })),
      explanation: 'Der Fall zeigt, welche Aufgabe ein Wort im Satz hat.'
    });
  }
};

/** Präposition + Nomen; „in“ steht mit beiden Fällen, je nach Frage. */
const PHRASES = [
  ['ad', 'villa', 'akk'], ['per', 'silva', 'akk'], ['post', 'templum', 'akk'], ['ante', 'villa', 'akk'],
  ['apud', 'senator', 'akk'], ['contrā', 'senator', 'akk'],
  ['cum', 'amicus', 'abl'], ['cum', 'ancilla', 'abl'], ['sine', 'donum', 'abl'], ['dē', 'equus', 'abl'],
  ['ex', 'hortus', 'abl'], ['ex', 'oppidum', 'abl'],
  ['in', 'hortus', 'abl', 'wo?'], ['in', 'hortus', 'akk', 'wohin?'],
  ['in', 'silva', 'abl', 'wo?'], ['in', 'silva', 'akk', 'wohin?'],
  ['in', 'forum', 'abl', 'wo?'], ['in', 'oppidum', 'akk', 'wohin?']
];

function phrase(ctx) {
  const [prep, nounId, caseId, question] = ctx.rng.pick(PHRASES);
  const noun = byId(ctx.data.nouns, nounId);
  const number = ctx.rng.pick(NUMBER_IDS);
  const forms = decline(noun, ctx.data.declensions);
  const form = forms[number][CASE_IDS.indexOf(caseId)].text;
  return {
    prep: shown(prep),
    noun,
    caseId,
    number,
    form,
    hint: question ? ` (${question})` : '',
    distractors: unique([...forms.sg, ...forms.pl].map((f) => f.text))
  };
}

const phraseExplanation = (p) =>
  `${p.prep}${p.hint} steht mit dem ${CASE_LABEL[p.caseId]}: ${p.prep} ${p.form}.`;

/** Zwei Bedeutungen überschneiden sich, wenn sie ein Wort teilen (bei / zu, bei). */
function overlaps(a, b) {
  const words = (text) => text.toLowerCase().split(/[^a-zäöüß]+/).filter((w) => w.length > 1);
  return words(a).some((w) => words(b).includes(w));
}

export const praepositionen = {
  mc(ctx) {
    const variant = ctx.rng.pick(['case', 'meaning', 'form']);
    if (variant === 'case') {
      const entry = ctx.rng.pick(prepositions(ctx));
      return fixedChoice({
        prompt: 'Welcher Fall steht nach dieser Präposition?',
        latin: entry.la,
        options: Object.values(CASE_LABEL),
        correct: CASE_LABEL[entry.case],
        explanation: `${entry.la} (${entry.de}) steht mit dem ${CASE_LABEL[entry.case]}.`
      });
    }
    if (variant === 'meaning') {
      const entry = ctx.rng.pick(prepositions(ctx));
      return choice(ctx, {
        prompt: 'Was bedeutet diese Präposition?',
        latin: entry.la,
        correct: entry.de,
        distractors: prepositions(ctx).map((p) => p.de).filter((de) => !overlaps(de, entry.de)),
        explanation: `${entry.la}: ${entry.de} – mit ${CASE_LABEL[entry.case]}.`
      });
    }
    const p = phrase(ctx);
    return choice(ctx, {
      prompt: `Welche Form passt?${p.hint}`,
      latin: `${p.prep} ___`,
      context: `${p.noun.nom} (${p.noun.de}), ${p.number === 'sg' ? 'Singular' : 'Plural'}`,
      correct: p.form,
      distractors: distinctFromCorrect(ctx, p),
      explanation: phraseExplanation(p)
    });
  },
  cloze(ctx) {
    const p = phrase(ctx);
    return cloze(ctx, {
      prompt: `Setze „${p.noun.nom}“ (${p.noun.de}) im ${p.number === 'sg' ? 'Singular' : 'Plural'} ein.${p.hint}`,
      before: `${p.prep} `,
      after: '',
      answer: p.form,
      distractors: distinctFromCorrect(ctx, p),
      explanation: phraseExplanation(p)
    });
  },
  assign(ctx) {
    const pool = prepositions(ctx).filter((p) => p.case !== 'both');
    const akk = ctx.rng.sample(pool.filter((p) => p.case === 'akk'), 3);
    const abl = ctx.rng.sample(pool.filter((p) => p.case === 'abl'), 3);
    const slots = ctx.rng.shuffle([...akk, ...abl]).map((p) => ({ label: p.la, latinLabel: true, answer: CASE_LABEL[p.case] }));
    return assignment(ctx, {
      prompt: 'Welcher Fall gehört zu welcher Präposition?',
      slots,
      explanation: shown('ā, ab, ē, ex und dē, cum und sine, prō und prae – stehen mit dem Ablativ.')
    });
  },
  connect(ctx) {
    const pool = [];
    for (const entry of ctx.rng.shuffle(prepositions(ctx))) {
      if (!pool.some((other) => overlaps(other.de, entry.de))) pool.push(entry);
    }
    return connection(ctx, {
      prompt: 'Verbinde jede Präposition mit ihrer Bedeutung.',
      leftLatin: true,
      pairs: pool.map((p) => ({ left: p.la, right: p.de })),
      explanation: 'Lerne Präpositionen immer zusammen mit ihrem Fall.'
    });
  }
};

/** Formen, die bei „in“ unter der anderen Frage richtig wären, bleiben als Falle erlaubt. */
function distinctFromCorrect(ctx, p) {
  return p.distractors.filter((text) => text !== p.form);
}

const words = (ctx) => ctx.data.vocabulary.words;
const className = (ctx, id) => ctx.data.vocabulary.wordClasses.find((c) => c.id === id).name;

export const wortarten = {
  mc(ctx) {
    const word = ctx.rng.pick(words(ctx));
    return choice(ctx, {
      prompt: 'Zu welcher Wortart gehört dieses Wort?',
      latin: word.la,
      context: word.de,
      correct: className(ctx, word.class),
      distractors: ctx.data.vocabulary.wordClasses.map((c) => c.name),
      explanation: `${word.la} (${word.de}) ist ein Wort der Wortart ${className(ctx, word.class)}.`
    });
  },
  assign(ctx) {
    const chosen = ctx.rng.sample(words(ctx), 5);
    return assignment(ctx, {
      prompt: 'Bestimme die Wortarten.',
      slots: chosen.map((w) => ({ label: `${w.la} – ${w.de}`, latinLabel: true, answer: className(ctx, w.class) })),
      explanation: chosen.map((w) => `${w.la}: ${className(ctx, w.class)}`).join(' · ')
    });
  }
};

const roleSentences = (ctx) =>
  ctx.data.sentences.sentences.filter((s) => unique(s.parts.map((p) => p.role)).length === s.parts.length);

const sentenceSolution = (ctx, sentence) =>
  `${sentence.parts.map((p) => `${p.text} = ${roleName(ctx, p.role)}`).join(', ')}. (${sentence.de})`;

export const satzglieder = {
  mc(ctx) {
    const sentence = ctx.rng.pick(ctx.data.sentences.sentences);
    const part = ctx.rng.pick(sentence.parts);
    if (ctx.rng.next() < 0.35 && sentence.parts.length > 2) {
      return choice(ctx, {
        prompt: `Welcher Teil ist das ${roleName(ctx, part.role)}?`,
        latin: sentence.la,
        correct: part.text,
        distractors: sentence.parts.filter((p) => p.role !== part.role).map((p) => p.text),
        explanation: sentenceSolution(ctx, sentence)
      });
    }
    return choice(ctx, {
      prompt: `Welches Satzglied ist „${part.text}“?`,
      latin: sentence.la,
      highlight: part.text,
      correct: roleName(ctx, part.role),
      distractors: ctx.data.sentences.roles.map((r) => r.name),
      explanation: sentenceSolution(ctx, sentence)
    });
  },
  assign(ctx) {
    const sentence = ctx.rng.pick(roleSentences(ctx).filter((s) => s.parts.length >= 3));
    return assignment(ctx, {
      prompt: 'Bestimme die Satzglieder.',
      context: sentence.la,
      slots: sentence.parts.map((p) => ({ label: p.text, latinLabel: true, answer: roleName(ctx, p.role) })),
      explanation: sentenceSolution(ctx, sentence)
    });
  },
  connect(ctx) {
    const sentence = ctx.rng.pick(roleSentences(ctx).filter((s) => s.parts.length >= 3));
    return connection(ctx, {
      prompt: 'Verbinde jeden Satzteil mit seinem Satzglied.',
      context: sentence.la,
      leftLatin: true,
      pairs: sentence.parts.map((p) => ({ left: p.text, right: roleName(ctx, p.role) })),
      explanation: sentenceSolution(ctx, sentence)
    });
  }
};
