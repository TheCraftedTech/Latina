// Aufgaben zu Personalendungen, Konjugationen und esse/posse.
import { byId } from '../../core/data.js';
import { conjugate, germanForm, imperative, infinitive, isIrregular, analyzeVerbForm } from '../../grammar/verbs.js';
import { choice, fixedChoice, assignment, connection, cloze, endingOf, withoutEnding, uniqueBy } from '../helpers.js';

const regularVerbs = (ctx) => ctx.data.verbs.filter((v) => !isIrregular(v));
const esseVerbs = (ctx) => ['esse', 'posse'].map((id) => byId(ctx.data.verbs, id));

const tenseName = (ctx, id) => ctx.data.paradigms.tenses.find((t) => t.id === id).name;
const person = (ctx, i) => ctx.data.paradigms.persons[i];
const forms = (ctx, verb, tense) => conjugate(verb, ctx.data.paradigms, tense);

function pickForm(ctx, verbs) {
  const verb = ctx.rng.pick(verbs);
  const tense = ctx.rng.pick(ctx.settings.tenses);
  const index = ctx.rng.int(6);
  return { verb, tense, index, form: forms(ctx, verb, tense)[index] };
}

/** Alle Formen eines Verbs in den gewählten Zeiten samt deutscher Übersetzung. */
const allForms = (ctx, verb) =>
  ctx.settings.tenses.flatMap((tense) =>
    forms(ctx, verb, tense).map((form, index) => ({ tense, index, la: form.text, de: germanForm(verb, tense, index) }))
  );

const lemma = (ctx, verb) => `${infinitive(verb, ctx.data.paradigms)} (${verb.de.inf})`;

// ---------- Einzelne Fragearten ----------

function askPerson(ctx, verbs) {
  const { verb, tense, index, form } = pickForm(ctx, verbs);
  const options = ctx.data.paradigms.persons.map((p) => p.name);
  const ending = endingOf(form);
  return fixedChoice({
    prompt: 'Welche Person steckt in der Verbform?',
    latin: form.text,
    options,
    correct: options[index],
    solutionForm: form,
    explanation: `${form.text} endet auf -${ending}: ${person(ctx, index).name} („${germanForm(verb, tense, index)}“).`
  });
}

function askFormForGerman(ctx, verbs) {
  const { verb, tense, index, form } = pickForm(ctx, verbs);
  return choice(ctx, {
    prompt: `Welche Form heißt „${germanForm(verb, tense, index)}“?`,
    correct: form.text,
    distractors: allForms(ctx, verb).map((f) => f.la),
    explanation: `${form.text}: ${person(ctx, index).name}, ${tenseName(ctx, tense)} von ${lemma(ctx, verb)}.`
  });
}

function askMeaning(ctx, verbs) {
  const { verb, tense, index, form } = pickForm(ctx, verbs);
  // Bei mehrdeutigen Formen (venit) darf keine zweite richtige Übersetzung zur Wahl stehen.
  const valid = analyzeVerbForm(form.text, verb, ctx.data.paradigms).map((a) => germanForm(verb, a.tense, a.personIndex));
  return choice(ctx, {
    prompt: 'Was bedeutet diese Form?',
    latin: form.text,
    correct: germanForm(verb, tense, index),
    distractors: allForms(ctx, verb).map((f) => f.de).filter((de) => !valid.includes(de)),
    explanation: `${form.text}: ${person(ctx, index).name}, ${tenseName(ctx, tense)} von ${lemma(ctx, verb)}.`
  });
}

function askConjugationClass(ctx) {
  const verb = ctx.rng.pick(regularVerbs(ctx));
  const names = Object.values(ctx.data.paradigms.conjugations).map((c) => c.name);
  const conjugation = ctx.data.paradigms.conjugations[verb.conjugation];
  const first = forms(ctx, verb, 'praesens')[0].text;
  return fixedChoice({
    prompt: 'Zu welcher Konjugation gehört dieses Verb?',
    latin: `${infinitive(verb, ctx.data.paradigms)}, ${first}`,
    options: names,
    correct: conjugation.name,
    explanation: `${infinitive(verb, ctx.data.paradigms)} (${verb.de.inf}) gehört zur ${conjugation.name}.`
  });
}

function askImperative(ctx) {
  const verb = ctx.rng.pick(regularVerbs(ctx));
  const [singular, plural] = imperative(verb, ctx.data.paradigms);
  const wantPlural = ctx.rng.next() < 0.5;
  const present = forms(ctx, verb, 'praesens');
  const correct = wantPlural ? plural : singular;
  return choice(ctx, {
    prompt: `Wie heißt der Imperativ ${wantPlural ? 'Plural' : 'Singular'} von „${infinitive(verb, ctx.data.paradigms)}“?`,
    correct,
    distractors: [singular, plural, present[2].text, present[4].text, present[5].text, present[1].text],
    explanation: `Imperativ von ${lemma(ctx, verb)}: ${singular}! ${plural}!`
  });
}

function askTense(ctx, verbs) {
  const { verb, tense, form } = pickForm(ctx, verbs);
  const tenses = new Set(analyzeVerbForm(form.text, verb, ctx.data.paradigms).map((a) => a.tense));
  if (tenses.size > 1) return null;
  const options = ctx.data.paradigms.tenses.map((t) => t.name);
  return fixedChoice({
    prompt: 'In welcher Zeit steht diese Form?',
    latin: form.text,
    options,
    correct: tenseName(ctx, tense),
    explanation: `${form.text} ist ${tenseName(ctx, tense)} von ${lemma(ctx, verb)}.`
  });
}

function connectForms(ctx, verbs) {
  const chosen = ctx.rng.sample(verbs, 2);
  const tense = ctx.rng.pick(ctx.settings.tenses);
  const pairs = chosen.flatMap((verb) =>
    forms(ctx, verb, tense).map((form, i) => ({ left: form.text, right: germanForm(verb, tense, i) }))
  );
  return connection(ctx, {
    prompt: 'Verbinde jede lateinische Form mit ihrer Bedeutung.',
    leftLatin: true,
    pairs,
    explanation: 'Achte auf die Personalendung: Sie zeigt, wer handelt.'
  });
}

function tableOf(ctx, ids, tense) {
  const verbs = ids.map((id) => byId(ctx.data.verbs, id));
  const columns = verbs.map((v) => forms(ctx, v, tense));
  return {
    title: `${verbs.map((v) => `${infinitive(v, ctx.data.paradigms)} (${v.de.inf})`).join(' und ')} · ${tenseName(ctx, tense)}`,
    corner: 'Person',
    columns: verbs.map((v) => infinitive(v, ctx.data.paradigms)),
    rows: ctx.data.paradigms.persons.map((p, i) => ({ label: p.short, cells: columns.map((c) => c[i]) }))
  };
}

// ---------- Themen ----------

export const personalendungen = {
  mc(ctx) {
    const verbs = [...regularVerbs(ctx), byId(ctx.data.verbs, 'esse')];
    const variant = ctx.rng.pick(['person', 'person', 'person', 'ending', 'form']);
    if (variant === 'person') return askPerson(ctx, verbs);
    if (variant === 'form') return askFormForGerman(ctx, regularVerbs(ctx));
    const tense = ctx.rng.pick(ctx.settings.tenses);
    const index = ctx.rng.int(6);
    const endings = ctx.data.paradigms.endings[tense].map((e) => `-${e}`);
    return choice(ctx, {
      prompt: `Welche Endung hat die ${person(ctx, index).name} („${person(ctx, index).pronoun}“) im ${tenseName(ctx, tense)}?`,
      correct: endings[index],
      distractors: endings,
      explanation: `${tenseName(ctx, tense)}: ${endings.join(', ')} – von ich bis sie.`
    });
  },
  assign(ctx) {
    const tense = ctx.rng.pick(ctx.settings.tenses);
    const endings = ctx.data.paradigms.endings[tense];
    return assignment(ctx, {
      prompt: `Ordne jeder Person ihre Endung zu (${tenseName(ctx, tense)}).`,
      tilesLatin: true,
      slots: ctx.data.paradigms.persons.map((p, i) => ({ label: `${p.short} (${p.pronoun})`, answer: `-${endings[i]}` })),
      explanation: `${tenseName(ctx, tense)}: ${endings.map((e) => `-${e}`).join(', ')}.`
    });
  },
  connect(ctx) {
    const { verb, tense } = pickForm(ctx, regularVerbs(ctx));
    return connection(ctx, {
      prompt: `Verbinde Person und Form von „${infinitive(verb, ctx.data.paradigms)}“ (${tenseName(ctx, tense)}).`,
      rightLatin: true,
      pairs: forms(ctx, verb, tense).map((form, i) => ({
        left: `${person(ctx, i).pronoun} (${person(ctx, i).short})`,
        right: form.text
      })),
      explanation: `Endungen: ${ctx.data.paradigms.endings[tense].map((e) => `-${e}`).join(', ')}.`
    });
  },
  cloze(ctx) {
    const { verb, tense, index, form } = pickForm(ctx, regularVerbs(ctx));
    return cloze(ctx, {
      prompt: `Ergänze die Endung: „${germanForm(verb, tense, index)}“`,
      before: withoutEnding(form),
      after: '',
      answer: endingOf(form),
      distractors: ctx.data.paradigms.endings[tense],
      size: 6,
      explanation: `${form.text}: ${person(ctx, index).name} – Endung -${endingOf(form)}.`
    });
  }
};

function verbTopic(verbsFor, extraMc) {
  return {
    mc(ctx) {
      const verbs = verbsFor(ctx);
      const variants = ['meaning', 'form', 'person', ...extraMc];
      if (ctx.settings.tenses.length > 1) variants.push('tense');
      const variant = ctx.rng.pick(variants);
      if (variant === 'meaning') return askMeaning(ctx, verbs);
      if (variant === 'form') return askFormForGerman(ctx, verbs);
      if (variant === 'person') return askPerson(ctx, verbs);
      if (variant === 'class') return askConjugationClass(ctx);
      if (variant === 'imperative') return askImperative(ctx);
      return askTense(ctx, verbs);
    },
    connect: (ctx) => connectForms(ctx, verbsFor(ctx))
  };
}

export const konjugationen = {
  ...verbTopic(regularVerbs, ['class', 'imperative']),
  cloze(ctx) {
    const { verb, tense, index, form } = pickForm(ctx, regularVerbs(ctx));
    return cloze(ctx, {
      prompt: `Wie heißt „${germanForm(verb, tense, index)}“? (${infinitive(verb, ctx.data.paradigms)}, ${tenseName(ctx, tense)})`,
      before: '',
      after: '',
      answer: form.text,
      distractors: allForms(ctx, verb).map((f) => f.la),
      explanation: `${form.text}: ${person(ctx, index).name}, ${tenseName(ctx, tense)}.`
    });
  },
  table(ctx) {
    // Je ein Verb aus zwei verschiedenen Konjugationen.
    const byClass = uniqueBy(ctx.rng.shuffle(regularVerbs(ctx)), (v) => v.conjugation);
    return tableOf(ctx, byClass.slice(0, 2).map((v) => v.id), ctx.rng.pick(ctx.settings.tenses));
  }
};

const SUBJECTS = ['Ego', 'Tu', 'Senator', 'Nos', 'Vos', 'Puellae'];
const PLACES = ['in horto', 'in villa', 'in silva', 'in foro', 'in templo'];

export const esse = {
  ...verbTopic(esseVerbs, []),
  cloze(ctx) {
    const verb = byId(ctx.data.verbs, 'esse');
    const tense = ctx.rng.pick(ctx.settings.tenses);
    const index = ctx.rng.int(6);
    const all = forms(ctx, verb, tense);
    const sentence = `${SUBJECTS[index]} ${ctx.rng.pick(PLACES)}`;
    return cloze(ctx, {
      prompt: `Setze die passende Form von esse ein (${tenseName(ctx, tense)}).`,
      before: `${sentence} `,
      after: '.',
      answer: all[index].text,
      distractors: all.map((f) => f.text),
      explanation: `${SUBJECTS[index]} → ${person(ctx, index).name}: ${all[index].text}.`
    });
  },
  table: (ctx) => tableOf(ctx, ['esse', 'posse'], ctx.rng.pick(ctx.settings.tenses))
};
