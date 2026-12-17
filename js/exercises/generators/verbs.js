// Aufgaben zu Personalendungen, Konjugationen, unregelmäßigen Verben und Deponentien.
import { byId } from '../../core/data.js';
import { conjugate, germanForm, imperative, infinitive, isIrregular, analyzeVerbForm, BASIC_TENSES, SUBJUNCTIVE_TENSES } from '../../grammar/verbs.js';
import { choice, fixedChoice, assignment, connection, cloze, endingOf, withoutEnding, uniqueBy, dative } from '../helpers.js';
import { bare, shown } from '../../core/macrons.js';

const regularVerbs = (ctx) => ctx.data.focus?.verbs ?? ctx.data.verbs.filter((v) => !isIrregular(v));
const esseVerbs = (ctx) => ['esse', 'posse'].map((id) => byId(ctx.data.verbs, id));
const irregularVerbs = (ctx) => ['ire', 'ferre', 'velle', 'nolle', 'malle'].map((id) => byId(ctx.data.verbs, id));
const deponentVerbs = (ctx) => ctx.data.deponents;

const tenseName = (ctx, id) => ctx.data.paradigms.tenses.find((t) => t.id === id).name;
const person = (ctx, i) => ctx.data.paradigms.persons[i];
const forms = (ctx, verb, slot) => conjugate(verb, ctx.data.paradigms, slot.tense, slot);

const BASIC = { tense: 'praesens', mood: 'ind', voice: 'act' };
/** „Imperfekt“, „Imperfekt Konjunktiv“, „Perfekt Passiv“. */
const slotName = (ctx, { tense, mood, voice }) =>
  [tenseName(ctx, tense), mood === 'sub' ? 'Konjunktiv' : null, voice === 'pass' ? 'Passiv' : null].filter(Boolean).join(' ');

/** Die eingestellten Kombinationen aus Zeit, Modus und Aktiv/Passiv, die alle diese Verben haben. */
function slots(ctx, ...verbs) {
  const { tenses, moods = ['ind'], voices = ['act'] } = ctx.settings;
  const list = moods.flatMap((mood) =>
    voices.flatMap((voice) =>
      tenses
        .filter((tense) => mood === 'ind' || SUBJUNCTIVE_TENSES.includes(tense))
        .map((tense) => ({ tense, mood, voice }))
    )
  );
  const usable = list.filter((slot) =>
    verbs.every((verb) => (slot.voice === 'act' || verb.passive) && forms(ctx, verb, slot))
  );
  return usable.length ? usable : [BASIC];
}

function pickForm(ctx, verbs, only = () => true) {
  const verb = ctx.rng.pick(verbs);
  const possible = slots(ctx, verb).filter(only);
  const slot = possible.length ? ctx.rng.pick(possible) : BASIC;
  const index = ctx.rng.int(6);
  return { verb, slot, index, form: forms(ctx, verb, slot)[index] };
}

const indicative = (slot) => slot.mood === 'ind';

/** Alle Formen eines Verbs in den gewählten Kombinationen. */
const allForms = (ctx, verb) =>
  slots(ctx, verb).flatMap((slot) =>
    forms(ctx, verb, slot).map((form, index) => ({
      slot,
      index,
      la: form.text,
      de: indicative(slot) ? germanForm(verb, slot.tense, index, slot.voice) : null
    }))
  );

const lemma = (ctx, verb) => `${infinitive(verb, ctx.data.paradigms)} (${verb.de.inf})`;
/** „3. Person Singular Imperfekt Konjunktiv“ */
const parseName = (ctx, slot, index) => `${person(ctx, index).name} ${slotName(ctx, slot)}`;

// ---------- Einzelne Fragearten ----------

function askPerson(ctx, verbs) {
  const { verb, slot, index, form } = pickForm(ctx, verbs);
  const options = ctx.data.paradigms.persons.map((p) => p.name);
  const meaning = indicative(slot) ? ` („${germanForm(verb, slot.tense, index, slot.voice)}“)` : '';
  // Zusammengesetzte Formen (amatus sum): die Person steht in der Form von esse.
  const ending = endingOf(form);
  const clue = form.text.includes(' ') && !bare(form.text).startsWith('non ')
    ? `In „${form.text}“ zeigt „${form.text.split(' ')[1]}“ die Person`
    : ending
      ? `${form.text} endet auf -${ending}`
      : `${form.text} gehört zu ${lemma(ctx, verb)}`;
  return fixedChoice({
    prompt: 'Welche Person steckt in der Verbform?',
    latin: form.text,
    options,
    correct: options[index],
    solutionForm: form,
    explanation: `${clue}: ${person(ctx, index).name}${meaning}.`
  });
}

function askFormForGerman(ctx, verbs) {
  const { verb, slot, index, form } = pickForm(ctx, verbs, indicative);
  const german = germanForm(verb, slot.tense, index, slot.voice);
  return choice(ctx, {
    prompt: `Welche Form heißt „${german}“?`,
    correct: form.text,
    distractors: allForms(ctx, verb).map((f) => f.la),
    explanation: `${form.text}: ${parseName(ctx, slot, index)} von ${lemma(ctx, verb)}.`
  });
}

function askMeaning(ctx, verbs) {
  const { verb, slot, index, form } = pickForm(ctx, verbs, indicative);
  // Bei mehrdeutigen Formen (venit) darf keine zweite richtige Übersetzung zur Wahl stehen.
  const valid = analyzeVerbForm(form.text, verb, ctx.data.paradigms)
    .filter(indicative)
    .map((a) => germanForm(verb, a.tense, a.personIndex, a.voice));
  return choice(ctx, {
    prompt: 'Was bedeutet diese Form?',
    latin: form.text,
    correct: germanForm(verb, slot.tense, index, slot.voice),
    distractors: allForms(ctx, verb).map((f) => f.de).filter((de) => de && !valid.includes(de)),
    explanation: `${form.text}: ${parseName(ctx, slot, index)} von ${lemma(ctx, verb)}.`
  });
}

/** Die Form vollständig bestimmen – auch für den Konjunktiv, der keine feste Übersetzung hat. */
function askParse(ctx, verbs) {
  const { verb, slot, index, form } = pickForm(ctx, verbs);
  const valid = analyzeVerbForm(form.text, verb, ctx.data.paradigms).map((a) => parseName(ctx, a, a.personIndex));
  return choice(ctx, {
    prompt: 'Bestimme die Form.',
    latin: form.text,
    correct: parseName(ctx, slot, index),
    distractors: allForms(ctx, verb).map((f) => parseName(ctx, f.slot, f.index)).filter((name) => !valid.includes(name)),
    explanation: `${form.text}: ${parseName(ctx, slot, index)} von ${lemma(ctx, verb)}.`
  });
}

/** Ohne Übersetzung nach der Form fragen: „2. Person Plural Perfekt Konjunktiv von amare“. */
function askFormForName(ctx, verbs) {
  const { verb, slot, index, form } = pickForm(ctx, verbs);
  return choice(ctx, {
    prompt: `Welche Form ist ${parseName(ctx, slot, index)} von „${infinitive(verb, ctx.data.paradigms)}“?`,
    correct: form.text,
    distractors: allForms(ctx, verb).map((f) => f.la),
    explanation: `${form.text}: ${parseName(ctx, slot, index)} von ${lemma(ctx, verb)}.`
  });
}

/** „Indikativ oder Konjunktiv?“ bzw. „Aktiv oder Passiv?“ – nur bei eindeutigen Formen. */
function askKind(ctx, verbs, key, question, names) {
  const { verb, slot, form } = pickForm(ctx, verbs);
  const found = new Set(analyzeVerbForm(form.text, verb, ctx.data.paradigms).map((a) => a[key]));
  if (found.size > 1) return null;
  return fixedChoice({
    prompt: question,
    latin: form.text,
    options: Object.values(names),
    correct: names[slot[key]],
    explanation: `${form.text} ist ${slotName(ctx, slot)} von ${lemma(ctx, verb)}.`
  });
}

function askConjugationClass(ctx) {
  const verb = ctx.rng.pick(regularVerbs(ctx));
  const names = Object.values(ctx.data.paradigms.conjugations).map((c) => c.name);
  const conjugation = ctx.data.paradigms.conjugations[verb.conjugation];
  const first = forms(ctx, verb, BASIC)[0].text;
  return fixedChoice({
    prompt: 'Zu welcher Konjugation gehört dieses Verb?',
    latin: `${infinitive(verb, ctx.data.paradigms)}, ${first}`,
    options: names,
    correct: conjugation.name,
    explanation: `${infinitive(verb, ctx.data.paradigms)} (${verb.de.inf}) gehört zur ${dative(conjugation.name)}.`
  });
}

function askImperative(ctx, verbs) {
  const verb = ctx.rng.pick(verbs.filter((v) => imperative(v, ctx.data.paradigms)));
  const [singular, plural] = imperative(verb, ctx.data.paradigms);
  const wantPlural = ctx.rng.next() < 0.5;
  const present = forms(ctx, verb, BASIC);
  const correct = wantPlural ? plural : singular;
  return choice(ctx, {
    prompt: `Wie heißt der Imperativ ${wantPlural ? 'Plural' : 'Singular'} von „${infinitive(verb, ctx.data.paradigms)}“?`,
    correct,
    distractors: [singular, plural, present[2].text, present[4].text, present[5].text, present[1].text],
    explanation: `Imperativ von ${lemma(ctx, verb)}: ${singular}! ${plural}!`
  });
}

function askTense(ctx, verbs) {
  const { verb, slot, form } = pickForm(ctx, verbs);
  const tenses = new Set(analyzeVerbForm(form.text, verb, ctx.data.paradigms).map((a) => a.tense));
  if (tenses.size > 1) return null;
  // Zur Wahl stehen die eingestellten Zeiten, mindestens die drei des Anfangs.
  const options = ctx.data.paradigms.tenses
    .filter((t) => BASIC_TENSES.includes(t.id) || ctx.settings.tenses.includes(t.id))
    .map((t) => t.name);
  return fixedChoice({
    prompt: 'In welcher Zeit steht diese Form?',
    latin: form.text,
    options,
    correct: tenseName(ctx, slot.tense),
    explanation: `${form.text} ist ${slotName(ctx, slot)} von ${lemma(ctx, verb)}.`
  });
}

/** Bei unregelmäßigen Verben das Wichtigste: zu welchem Verb gehört „vis“? */
function askVerb(ctx, verbs) {
  const { verb, slot, index, form } = pickForm(ctx, verbs);
  const names = verbs.map((v) => infinitive(v, ctx.data.paradigms));
  return fixedChoice({
    prompt: 'Zu welchem Verb gehört diese Form?',
    latin: form.text,
    options: names,
    correct: infinitive(verb, ctx.data.paradigms),
    explanation: `${form.text}: ${parseName(ctx, slot, index)} von ${lemma(ctx, verb)}.`
  });
}

/** Die typische Falle: ein Deponens wird trotz passiver Endung aktiv übersetzt. */
function askDeponentMeaning(ctx, verbs) {
  const verb = ctx.rng.pick(verbs.filter((v) => v.transitive));
  const tense = ctx.rng.pick(ctx.settings.tenses);
  const index = ctx.rng.int(6);
  const form = conjugate(verb, ctx.data.paradigms, tense)[index];
  const active = germanForm(verb, tense, index);
  const passive = germanForm(verb, tense, index, 'pass');
  const other = (index + 3) % 6;
  const options = ctx.rng.shuffle([active, passive, germanForm(verb, tense, other), germanForm(verb, tense, other, 'pass')]);
  return {
    type: 'mc',
    prompt: 'Was bedeutet diese Form?',
    latin: form.text,
    options,
    answer: options.indexOf(active),
    explanation: `${infinitive(verb, ctx.data.paradigms)} ist ein Deponens: Die Form sieht passiv aus, heißt aber „${active}“.`
  };
}

function askActiveOrPassive(ctx, verbs) {
  const tense = ctx.rng.pick(ctx.settings.tenses);
  const index = ctx.rng.int(6);
  const deponent = ctx.rng.next() < 0.5;
  const verb = ctx.rng.pick(deponent ? verbs : regularVerbs(ctx).filter((v) => v.passive));
  const form = conjugate(verb, ctx.data.paradigms, tense, { voice: deponent ? 'act' : 'pass' })[index];
  const names = ['aktiv (Deponens)', 'passiv'];
  return fixedChoice({
    prompt: 'Wird diese Form aktiv oder passiv übersetzt?',
    latin: form.text,
    options: names,
    correct: names[deponent ? 0 : 1],
    explanation: deponent
      ? `${form.text} kommt von ${lemma(ctx, verb)}, einem Deponens: passive Form, aktive Bedeutung.`
      : `${form.text} kommt von ${lemma(ctx, verb)}. Das ist kein Deponens: Es gibt auch die aktiven Formen.`
  });
}

function connectForms(ctx, verbs) {
  const chosen = ctx.rng.sample(verbs, 2);
  const slot = ctx.rng.pick(slots(ctx, ...chosen));
  const german = indicative(slot);
  const pairs = chosen.flatMap((verb) =>
    forms(ctx, verb, slot).map((form, i) => ({
      left: form.text,
      right: german ? germanForm(verb, slot.tense, i, slot.voice) : `${person(ctx, i).short} von ${infinitive(verb, ctx.data.paradigms)}`
    }))
  );
  return connection(ctx, {
    prompt: german ? 'Verbinde jede lateinische Form mit ihrer Bedeutung.' : `Verbinde Form und Person (${slotName(ctx, slot)}).`,
    leftLatin: true,
    pairs,
    explanation: 'Achte auf die Personalendung: Sie zeigt, wer handelt.'
  });
}

function tableOf(ctx, verbs) {
  const slot = ctx.rng.pick(slots(ctx, ...verbs));
  const columns = verbs.map((v) => forms(ctx, v, slot));
  return {
    title: `${verbs.map((v) => `${infinitive(v, ctx.data.paradigms)} (${v.de.inf})`).join(' und ')} · ${slotName(ctx, slot)}`,
    corner: 'Person',
    columns: verbs.map((v) => infinitive(v, ctx.data.paradigms)),
    rows: ctx.data.paradigms.persons.map((p, i) => ({ label: p.short, cells: columns.map((c) => c[i]) }))
  };
}

// ---------- Themen ----------

// Bei diesen Zeiten sind die Endungen für alle Konjugationen gleich; nur sie taugen für „Personalendungen“.
const PASSIVE_ENDINGS = { praesens: ['or', 'ris', 'tur', 'mur', 'minī', 'ntur'], imperfekt: ['r', 'ris', 'tur', 'mur', 'minī', 'ntur'] };
const ACTIVE_ENDINGS = {
  plusquamperfekt: ['eram', 'erās', 'erat', 'erāmus', 'erātis', 'erant'],
  futur2: ['erō', 'eris', 'erit', 'erimus', 'eritis', 'erint']
};
const endingsFor = (ctx, { tense, voice }) => {
  if (voice === 'pass') return PASSIVE_ENDINGS[tense]?.map(shown);
  return ctx.data.paradigms.endings[tense] ?? ACTIVE_ENDINGS[tense]?.map(shown);
};
const uniform = (ctx) => (slot) => indicative(slot) && Boolean(endingsFor(ctx, slot));

/** Eine Zeit mit einheitlichen Endungen, ohne auf ein bestimmtes Verb festgelegt zu sein. */
function endingSlot(ctx) {
  const { tenses, voices = ['act'] } = ctx.settings;
  const list = voices.flatMap((voice) => tenses.map((tense) => ({ tense, mood: 'ind', voice }))).filter(uniform(ctx));
  return list.length ? ctx.rng.pick(list) : BASIC;
}
const endingList = (ctx, slot) => endingsFor(ctx, slot).map((e) => `-${e}`);

/** Die Personalendungen werden am Indikativ geübt. */
const indicativeOnly = (make) => (ctx) => make({ ...ctx, settings: { ...ctx.settings, moods: ['ind'] } });

const endingTasks = {
  mc(ctx) {
    const verbs = [...regularVerbs(ctx), byId(ctx.data.verbs, 'esse')];
    const variant = ctx.rng.pick(['person', 'person', 'person', 'ending', 'form']);
    if (variant === 'person') return askPerson(ctx, verbs);
    if (variant === 'form') return askFormForGerman(ctx, regularVerbs(ctx));
    const slot = endingSlot(ctx);
    const index = ctx.rng.int(6);
    const endings = endingList(ctx, slot);
    return choice(ctx, {
      prompt: `Welche Endung hat die ${person(ctx, index).name} („${person(ctx, index).pronoun}“) im ${slotName(ctx, slot)}?`,
      correct: endings[index],
      distractors: endings,
      explanation: `${slotName(ctx, slot)}: ${endings.join(', ')} – von ich bis sie.`
    });
  },
  assign(ctx) {
    const slot = endingSlot(ctx);
    const endings = endingList(ctx, slot);
    return assignment(ctx, {
      prompt: `Ordne jeder Person ihre Endung zu (${slotName(ctx, slot)}).`,
      tilesLatin: true,
      slots: ctx.data.paradigms.persons.map((p, i) => ({ label: `${p.short} (${p.pronoun})`, answer: endings[i] })),
      explanation: `${slotName(ctx, slot)}: ${endings.join(', ')}.`
    });
  },
  connect(ctx) {
    const { verb, slot } = pickForm(ctx, regularVerbs(ctx));
    return connection(ctx, {
      prompt: `Verbinde Person und Form von „${infinitive(verb, ctx.data.paradigms)}“ (${slotName(ctx, slot)}).`,
      rightLatin: true,
      pairs: forms(ctx, verb, slot).map((form, i) => ({
        left: `${person(ctx, i).pronoun} (${person(ctx, i).short})`,
        right: form.text
      })),
      explanation: 'Achte auf die Endung: Sie zeigt, wer handelt.'
    });
  },
  cloze(ctx) {
    const { verb, slot, index, form } = pickForm(ctx, regularVerbs(ctx), uniform(ctx));
    // Die Lücke ist genau die Personalendung, auch wenn die Form anders zerlegt ist.
    const ending = indicative(slot) && endingsFor(ctx, slot) ? endingsFor(ctx, slot)[index] : endingOf(form);
    return cloze(ctx, {
      prompt: `Ergänze die Endung: „${germanForm(verb, slot.tense, index, slot.voice)}“`,
      before: form.text.slice(0, -ending.length),
      after: '',
      answer: ending,
      distractors: endingsFor(ctx, slot),
      size: 6,
      explanation: `${form.text}: ${person(ctx, index).name} – Endung -${ending}.`
    });
  }
};

export const personalendungen = Object.fromEntries(Object.entries(endingTasks).map(([type, make]) => [type, indicativeOnly(make)]));

function verbTopic(verbsFor, extraMc) {
  return {
    mc(ctx) {
      const verbs = verbsFor(ctx);
      const { tenses, moods = ['ind'], voices = ['act'] } = ctx.settings;
      // Übersetzen lässt sich nur der Indikativ.
      const variants = [...(moods.includes('ind') ? ['meaning', 'form'] : []), 'person', ...extraMc];
      if (tenses.length > 1) variants.push('tense');
      if (moods.includes('sub')) variants.push('parse', 'parse', 'name', 'name');
      if (voices.includes('pass')) variants.push('parse');
      if (moods.length > 1) variants.push('mood');
      if (voices.length > 1) variants.push('voice');
      const variant = ctx.rng.pick(variants);
      if (variant === 'meaning') return askMeaning(ctx, verbs);
      if (variant === 'form') return askFormForGerman(ctx, verbs);
      if (variant === 'person') return askPerson(ctx, verbs);
      if (variant === 'class') return askConjugationClass(ctx);
      if (variant === 'imperative') return askImperative(ctx, verbs);
      if (variant === 'verb') return askVerb(ctx, verbs);
      if (variant === 'trap') return askDeponentMeaning(ctx, verbs);
      if (variant === 'activity') return askActiveOrPassive(ctx, verbs);
      if (variant === 'parse') return askParse(ctx, verbs);
      if (variant === 'name') return askFormForName(ctx, verbs);
      if (variant === 'mood') return askKind(ctx, verbs, 'mood', 'Indikativ oder Konjunktiv?', { ind: 'Indikativ', sub: 'Konjunktiv' });
      if (variant === 'voice') return askKind(ctx, verbs, 'voice', 'Aktiv oder Passiv?', { act: 'Aktiv', pass: 'Passiv' });
      return askTense(ctx, verbs);
    },
    connect: (ctx) => connectForms(ctx, verbsFor(ctx))
  };
}

/** Die ganze Form eintragen bzw. wählen. */
const formCloze = (verbsFor) => (ctx) => {
  const { verb, slot, index, form } = pickForm(ctx, verbsFor(ctx));
  const inf = infinitive(verb, ctx.data.paradigms);
  return cloze(ctx, {
    prompt: indicative(slot)
      ? `Wie heißt „${germanForm(verb, slot.tense, index, slot.voice)}“? (${inf}, ${slotName(ctx, slot)})`
      : `Wie heißt die ${parseName(ctx, slot, index)} von „${inf}“?`,
    before: '',
    after: '',
    answer: form.text,
    distractors: allForms(ctx, verb).map((f) => f.la),
    explanation: `${form.text}: ${parseName(ctx, slot, index)}.`
  });
};

export const konjugationen = {
  ...verbTopic(regularVerbs, ['class', 'imperative']),
  cloze: formCloze(regularVerbs),
  table(ctx) {
    // Je ein Verb aus zwei verschiedenen Konjugationen; beim Passiv nur Verben, die eines haben.
    const { voices = ['act'] } = ctx.settings;
    const passive = regularVerbs(ctx).filter((v) => v.passive);
    const pool = voices.includes('pass') && passive.length ? passive : regularVerbs(ctx);
    const byClass = uniqueBy(ctx.rng.shuffle(pool), (v) => v.conjugation);
    return tableOf(ctx, byClass.slice(0, 2));
  }
};

const SUBJECTS = ['Ego', 'Tu', 'Senator', 'Nos', 'Vos', 'Puellae'];
const PLACES = ['in horto', 'in villa', 'in silva', 'in foro', 'in templo'];

export const esse = {
  ...verbTopic(esseVerbs, []),
  cloze(ctx) {
    const verb = byId(ctx.data.verbs, 'esse');
    const possible = slots(ctx, verb).filter(indicative);
    const slot = possible.length ? ctx.rng.pick(possible) : BASIC;
    const index = ctx.rng.int(6);
    const all = forms(ctx, verb, slot);
    const sentence = `${SUBJECTS[index]} ${ctx.rng.pick(PLACES)}`;
    return cloze(ctx, {
      prompt: `Setze die passende Form von esse ein (${slotName(ctx, slot)}).`,
      before: `${sentence} `,
      after: '.',
      answer: all[index].text,
      distractors: all.map((f) => f.text),
      explanation: `${SUBJECTS[index]} → ${person(ctx, index).name}: ${all[index].text}.`
    });
  },
  table: (ctx) => tableOf(ctx, esseVerbs(ctx))
};

export const unregelmaessig = {
  ...verbTopic(irregularVerbs, ['verb', 'verb', 'imperative']),
  cloze: formCloze(irregularVerbs),
  table: (ctx) => tableOf(ctx, ctx.rng.sample(irregularVerbs(ctx), 2))
};

// Deponentien haben nur diese eine Reihe: passive Formen, aktive Bedeutung.
const activeOnly = (make) => (ctx) => make({ ...ctx, settings: { ...ctx.settings, voices: ['act'] } });

const deponentTasks = {
  ...verbTopic(deponentVerbs, ['trap', 'trap', 'activity', 'activity']),
  cloze: formCloze(deponentVerbs),
  table: (ctx) => tableOf(ctx, uniqueBy(ctx.rng.shuffle(deponentVerbs(ctx)), (v) => v.p1.slice(-3)).slice(0, 2))
};

export const deponentien = Object.fromEntries(Object.entries(deponentTasks).map(([type, make]) => [type, activeOnly(make)]));
