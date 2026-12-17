// Aufgaben zu den Partizipien: PPA, PPP, PFA. Die Formen bildet die Formen-Maschine.
import { conjugate, infinitive } from '../../grammar/verbs.js';
import { decline, NUMBER_IDS } from '../../grammar/nouns.js';
import { lexemeForms } from '../../grammar/morph/index.js';
import { participleParts, participleForms } from '../../grammar/morph/tables.js';
import { choice, fixedChoice, assignment, connection, cloze, unique } from '../helpers.js';
import { shown } from '../../core/macrons.js';

export const KINDS = {
  ppa: { name: 'Partizip Präsens Aktiv', sign: 'Erkennungszeichen: -ns, -ntis.' },
  ppp: { name: 'Partizip Perfekt Passiv', sign: 'Erkennungszeichen: -tus oder -sus, -a, -um.' },
  pfa: { name: 'Partizip Futur Aktiv', sign: 'Erkennungszeichen: -ūrus, -a, -um.' }
};
const KIND_IDS = Object.keys(KINDS);
const GENDER_IDS = ['m', 'f', 'n'];
// Ohne Vokativ.
const CASES = 5;

// Nur Personen, damit „lachend“ oder „gelobt“ zum Nomen passt.
const PEOPLE = ['puella', 'femina', 'ancilla', 'domina', 'amica', 'dominus', 'servus', 'amicus', 'puer', 'vir', 'senator', 'mercator', 'pater', 'mater', 'miles'];
const FITTING = {
  ppa: ['ridere', 'clamare', 'laborare', 'currere', 'venire', 'tacere', 'sedere', 'dormire', 'intrare'],
  ppp: ['laudare', 'monere', 'vocare', 'videre', 'audire', 'mittere', 'capere', 'ducere']
};

const cache = new WeakMap();
const join = (cell) => cell.join('');

/** Die Partizipien, die es bei diesem Verb gibt, mit allen Formen als Text. */
export function participlesOf(data, verb) {
  if (cache.has(verb)) return cache.get(verb);
  const first = (tense) => conjugate(verb, data.paradigms, tense)[0].text;
  const result = lexemeForms({ type: 'verb', pp: [first('praesens'), infinitive(verb, data.paradigms), first('perfekt'), verb.sup ?? ''] });
  const list = {};
  for (const part of participleParts(result)) {
    // Ein Passiv gibt es nur bei den Verben, die es auch in den Übungen haben dürfen.
    if (part.id === 'ppp' && !verb.passive) continue;
    if (part.id !== 'ppa' && !verb.sup) continue;
    const raw = participleForms(part);
    const forms = {};
    for (const g of GENDER_IDS) forms[g] = { sg: raw[g].sg.map(join), pl: raw[g].pl.map(join) };
    list[part.id] = { id: part.id, forms, nom: forms.m.sg[0] };
  }
  cache.set(verb, list);
  return list;
}

export function participleMeaning(verb, id) {
  const { inf, partizip } = verb.de;
  // „führen (Krieg)“ lässt sich nicht einsetzen.
  if (/[(,]/.test(inf)) return null;
  if (id === 'ppp') return partizip;
  if (id === 'pfa') return `einer, der ${inf} wird`;
  return /(^|\s)(sein|tun)$/.test(inf) ? `${inf}end` : `${inf}d`;
}

const regular = (data) => data.verbs.filter((v) => v.conjugation !== 'unregelmaessig');

/** Verben mit diesem Partizip; bei einer Lektion zuerst ihre. */
function verbsWith(ctx, id, only = () => true) {
  const fits = (v) => only(v) && Boolean(participlesOf(ctx.data, v)[id]);
  const chosen = (ctx.data.focus?.verbs ?? []).filter(fits);
  return chosen.length ? chosen : regular(ctx.data).filter(fits);
}

const lemma = (ctx, verb) => `${infinitive(verb, ctx.data.paradigms)} (${verb.de.inf})`;
const caseName = (ctx, i) => ctx.data.declensions.cases[i].name;
const numberName = (number) => (number === 'sg' ? 'Singular' : 'Plural');
const randomForm = (ctx, participle) => participle.forms[ctx.rng.pick(GENDER_IDS)][ctx.rng.pick(NUMBER_IDS)][ctx.rng.int(CASES)];

/** Irgendeine Form eines Partizips. */
function pickForm(ctx, id = ctx.rng.pick(KIND_IDS), verb = ctx.rng.pick(verbsWith(ctx, id))) {
  const participle = participlesOf(ctx.data, verb)[id];
  return { verb, id, participle, form: randomForm(ctx, participle) };
}

const signOf = (id) => shown(KINDS[id].sign);
const explain = (ctx, { verb, id, participle, form }) =>
  `${form} gehört zu ${participle.nom}, dem ${KINDS[id].name} von ${lemma(ctx, verb)}. ${signOf(id)}`;

const allForms = (participle) =>
  unique(GENDER_IDS.flatMap((g) => NUMBER_IDS.flatMap((n) => participle.forms[g][n].slice(0, CASES))));

/** Nomen und Partizip, die in Kasus, Numerus und Genus zusammenpassen. */
function agreement(ctx) {
  const id = ctx.rng.pick(['ppa', 'ppp']);
  const nouns = (ctx.data.baseNouns ?? ctx.data.nouns).filter((n) => PEOPLE.includes(n.id));
  const lessonNouns = nouns.filter((n) => ctx.data.focus?.nouns?.includes(n));
  const noun = ctx.rng.pick(lessonNouns.length ? lessonNouns : nouns);
  const verb = ctx.rng.pick(verbsWith(ctx, id, (v) => FITTING[id].includes(v.id)));
  const participle = participlesOf(ctx.data, verb)[id];
  const number = ctx.rng.pick(NUMBER_IDS);
  const caseIndex = ctx.rng.int(CASES);
  const nounForm = decline(noun, ctx.data.declensions)[number][caseIndex].text;
  const form = participle.forms[noun.gender][number][caseIndex];
  const wanted = `${caseName(ctx, caseIndex)} ${numberName(number)}`;
  return {
    id,
    verb,
    participle,
    nounForm,
    form,
    wanted,
    explanation: `${nounForm} ${form}: ${wanted}. Das Partizip richtet sich in Kasus, Numerus und Genus nach ${noun.nom}.`
  };
}

export const partizipien = {
  mc(ctx) {
    const variant = ctx.rng.pick(['kind', 'kind', 'meaning', 'verb', 'agree', 'agree']);
    if (variant === 'kind') {
      const picked = pickForm(ctx);
      return fixedChoice({
        prompt: 'Welches Partizip ist das?',
        latin: picked.form,
        context: `von ${lemma(ctx, picked.verb)}`,
        options: KIND_IDS.map((id) => KINDS[id].name),
        correct: KINDS[picked.id].name,
        explanation: explain(ctx, picked)
      });
    }
    if (variant === 'meaning') {
      const verb = ctx.rng.pick(verbsWith(ctx, 'ppp', (v) => Boolean(participleMeaning(v, 'ppp'))));
      const id = ctx.rng.pick(KIND_IDS);
      const participle = participlesOf(ctx.data, verb)[id];
      const other = ctx.rng.pick(regular(ctx.data).filter((v) => v !== verb && participleMeaning(v, id)));
      return choice(ctx, {
        prompt: 'Was bedeutet dieses Partizip?',
        latin: participle.nom,
        correct: participleMeaning(verb, id),
        distractors: [...KIND_IDS.filter((k) => k !== id).map((k) => participleMeaning(verb, k)), participleMeaning(other, id)],
        explanation: `${participle.nom} ist das ${KINDS[id].name} von ${lemma(ctx, verb)}: ${participleMeaning(verb, id)}.`
      });
    }
    if (variant === 'verb') {
      const picked = pickForm(ctx);
      // Nur Verben anbieten, zu denen diese Form sicher nicht gehört.
      const others = regular(ctx.data).filter(
        (v) => v !== picked.verb && !Object.values(participlesOf(ctx.data, v)).some((p) => allForms(p).includes(picked.form))
      );
      return choice(ctx, {
        prompt: 'Von welchem Verb kommt diese Form?',
        latin: picked.form,
        correct: infinitive(picked.verb, ctx.data.paradigms),
        distractors: others.map((v) => infinitive(v, ctx.data.paradigms)),
        explanation: explain(ctx, picked)
      });
    }
    const a = agreement(ctx);
    return choice(ctx, {
      prompt: `Welches ${KINDS[a.id].name} passt?`,
      latin: `${a.nounForm} ___`,
      context: `${a.wanted} · ${lemma(ctx, a.verb)}`,
      correct: a.form,
      distractors: allForms(a.participle),
      explanation: a.explanation
    });
  },
  cloze(ctx) {
    const a = agreement(ctx);
    return cloze(ctx, {
      prompt: `Ergänze das ${KINDS[a.id].name} von „${infinitive(a.verb, ctx.data.paradigms)}“ (${a.verb.de.inf}): ${a.wanted}.`,
      before: `${a.nounForm} `,
      after: '',
      answer: a.form,
      distractors: allForms(a.participle),
      explanation: a.explanation
    });
  },
  assign(ctx) {
    const picked = KIND_IDS.flatMap((id) => ctx.rng.sample(verbsWith(ctx, id), 2).map((verb) => pickForm(ctx, id, verb)));
    return assignment(ctx, {
      prompt: 'Welches Partizip ist das jeweils?',
      slots: ctx.rng.shuffle(picked).map((p) => ({ label: p.form, latinLabel: true, answer: KINDS[p.id].name })),
      explanation: KIND_IDS.map((id) => `${KINDS[id].name}: ${signOf(id)}`).join(' ')
    });
  },
  connect(ctx) {
    const pairs = KIND_IDS.flatMap((id) =>
      verbsWith(ctx, id, (v) => Boolean(participleMeaning(v, id))).map((verb) => ({
        left: participlesOf(ctx.data, verb)[id].nom,
        right: participleMeaning(verb, id)
      }))
    );
    return connection(ctx, {
      prompt: 'Verbinde jedes Partizip mit seiner Bedeutung.',
      leftLatin: true,
      pairs,
      explanation: shown('PPA: „-end“ (rīdēns – lachend). PPP: „ge-“ (laudātus – gelobt). PFA: kommt erst (laudātūrus – einer, der loben wird).')
    });
  },
  table(ctx) {
    const id = ctx.rng.pick(KIND_IDS);
    const verb = ctx.rng.pick(verbsWith(ctx, id));
    const participle = participlesOf(ctx.data, verb)[id];
    const number = ctx.rng.pick(NUMBER_IDS);
    return {
      title: `${participle.nom}: ${KINDS[id].name} von ${lemma(ctx, verb)} · ${numberName(number)}`,
      corner: 'Kasus',
      columns: ['maskulin', 'feminin', 'neutrum'],
      rows: ctx.data.declensions.cases.slice(0, CASES).map((c, i) => ({
        label: c.short,
        cells: GENDER_IDS.map((g) => ({ text: participle.forms[g][number][i] }))
      }))
    };
  }
};
