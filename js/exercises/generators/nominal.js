// Aufgaben zu Deklinationen, Pronomen, hic und Adjektiven.
import { byId } from '../../core/data.js';
import { decline, declineAdjective, analyzeNounForm, CASE_IDS, NUMBER_IDS } from '../../grammar/nouns.js';
import { nounTable, pronounTables } from '../../grammar/tables.js';
import { choice, assignment, connection, cloze, endingOf, withoutEnding, unique, dative } from '../helpers.js';
import { shown } from '../../core/macrons.js';

const GENDER_IDS = ['m', 'f', 'n'];
const GENDER_NAMES = { m: 'maskulin', f: 'feminin', n: 'neutrum' };

const DECLENSION_GROUPS = {
  a: { types: ['a'], name: 'a-Deklination' },
  o: { types: ['o', 'o-er', 'o-n'], name: 'o-Deklination' },
  kons: { types: ['kons', 'kons-n'], name: 'konsonantische Deklination' },
  i: { types: ['gemischt', 'i-n'], name: 'i- und gemischte Deklination' },
  u: { types: ['u'], name: 'u-Deklination' },
  e: { types: ['e'], name: 'e-Deklination' }
};
export const DECLENSION_OPTIONS = Object.entries(DECLENSION_GROUPS).map(([value, g]) => ({ value, label: g.name }));
export const DECLENSION_TYPES = Object.fromEntries(Object.entries(DECLENSION_GROUPS).map(([id, g]) => [id, g.types]));

const groupOf = (noun) => Object.values(DECLENSION_GROUPS).find((g) => g.types.includes(noun.type));

function enabledNouns(ctx) {
  const types = ctx.settings.declensions.flatMap((id) => DECLENSION_GROUPS[id]?.types ?? []);
  // Bei einer Lektion zählen ihre Nomen, auch wenn die Deklination nicht angehakt ist.
  const pool = ctx.data.focus?.nouns ?? ctx.data.nouns;
  const nouns = pool.filter((n) => types.includes(n.type));
  return nouns.length ? nouns : pool;
}

const caseName = (ctx, id) => ctx.data.declensions.cases.find((c) => c.id === id).name;
const numberName = (id) => (id === 'sg' ? 'Singular' : 'Plural');
const determination = (ctx, a) => `${caseName(ctx, a.case)} ${numberName(a.number)}`;
const allDeterminations = (ctx) =>
  CASE_IDS.flatMap((c) => NUMBER_IDS.map((n) => determination(ctx, { case: c, number: n })));

const lemma = (ctx, noun) => `${noun.nom}, ${decline(noun, ctx.data.declensions).sg[1].text}`;

/** Zufällige Stelle im Paradigma eines Nomens. */
function pickNounForm(ctx, noun = ctx.rng.pick(enabledNouns(ctx))) {
  const number = ctx.rng.pick(NUMBER_IDS);
  const caseIndex = ctx.rng.int(5);
  const forms = decline(noun, ctx.data.declensions);
  return { noun, forms, number, caseIndex, case: CASE_IDS[caseIndex], form: forms[number][caseIndex] };
}

/** Wie pickNounForm, aber nie der Nominativ Singular – der steht schon in der Frage. */
function pickAskedForm(ctx) {
  let picked = pickNounForm(ctx);
  while (picked.number === 'sg' && picked.caseIndex === 0) picked = pickNounForm(ctx, picked.noun);
  return picked;
}

const textsOf = (forms) => unique([...forms.sg, ...forms.pl].map((f) => f.text));

export const deklinationen = {
  mc(ctx) {
    const variant = ctx.rng.pick(['determine', 'determine', 'form', 'form', 'class']);
    if (variant === 'class') {
      const noun = ctx.rng.pick(enabledNouns(ctx));
      return choice(ctx, {
        prompt: 'Zu welcher Deklination gehört dieses Nomen?',
        latin: lemma(ctx, noun),
        correct: groupOf(noun).name,
        // Die i-Stämme nur anbieten, wenn die Klasse sie schon hat.
        distractors: DECLENSION_OPTIONS.filter((o) => o.value !== 'i' || ctx.settings.declensions.includes('i')).map((o) => o.label),
        explanation: `${lemma(ctx, noun)} (${noun.de}) gehört zur ${dative(groupOf(noun).name)}. Der Genitiv verrät es.`
      });
    }
    const { noun, form, number, case: caseId } = variant === 'form' ? pickAskedForm(ctx) : pickNounForm(ctx);
    if (variant === 'form') {
      const wanted = determination(ctx, { case: caseId, number });
      return choice(ctx, {
        prompt: `Wie heißt der ${wanted} von „${noun.nom}“ (${noun.de})?`,
        correct: form.text,
        distractors: textsOf(decline(noun, ctx.data.declensions)),
        explanation: `${wanted} von ${lemma(ctx, noun)}: ${form.text}.`
      });
    }
    const valid = analyzeNounForm(form.text, noun, ctx.data.declensions).map((a) => determination(ctx, a));
    return choice(ctx, {
      prompt: valid.length > 1 ? 'Welche Bestimmung ist für diese Form möglich?' : 'Bestimme Kasus und Numerus.',
      latin: form.text,
      context: `von ${lemma(ctx, noun)} (${noun.de})`,
      correct: determination(ctx, { case: caseId, number }),
      distractors: allDeterminations(ctx).filter((d) => !valid.includes(d)),
      explanation: `${form.text} kann sein: ${valid.join(' oder ')}.`
    });
  },
  cloze(ctx) {
    const picked = pickAskedForm(ctx);
    const { noun, forms, number, case: caseId, form } = picked;
    if (!endingOf(form)) return null;
    const wanted = determination(ctx, { case: caseId, number });
    const endings = [...forms.sg, ...forms.pl].map(endingOf).filter(Boolean);
    return cloze(ctx, {
      prompt: `Ergänze die Endung: ${wanted} von „${noun.nom}“ (${noun.de})`,
      before: withoutEnding(form),
      after: '',
      answer: endingOf(form),
      distractors: endings,
      explanation: `${wanted} von ${lemma(ctx, noun)}: ${form.text}.`
    });
  },
  table: (ctx) => nounTable(ctx.data, ctx.rng.pick(enabledNouns(ctx)).id)
};

// ---------- Personalpronomen und is, ea, id ----------

const PERSONAL_WORDS = ['ich', 'du', 'wir', 'ihr'];

function personalEntries(ctx) {
  const [group] = byId(ctx.data.pronouns, 'personal').groups;
  return group.rows.flatMap((row, c) =>
    row.map((form, i) => ({ form, column: i, caseIndex: c, label: `${caseName(ctx, CASE_IDS[c])} von „${PERSONAL_WORDS[i]}“` }))
  );
}

function isEaIdEntries(ctx) {
  return byId(ctx.data.pronouns, 'is-ea-id').groups.flatMap((group, n) =>
    group.rows.flatMap((row, c) =>
      row.map((form, g) => ({
        form,
        column: `${n}-${g}`,
        caseIndex: c,
        label: `${caseName(ctx, CASE_IDS[c])} ${group.label} ${GENDER_NAMES[GENDER_IDS[g]]}`
      }))
    )
  );
}

export const pronomen = {
  mc(ctx) {
    const personal = ctx.rng.next() < 0.6;
    const entries = personal ? personalEntries(ctx) : isEaIdEntries(ctx);
    const entry = ctx.rng.pick(entries);
    const suffix = personal ? '' : ' von is, ea, id';
    const sameForm = entries.filter((e) => e.form === entry.form).map((e) => e.label);
    if (ctx.rng.next() < 0.5) {
      return choice(ctx, {
        prompt: `Wie heißt der ${entry.label}${suffix}?`,
        correct: entry.form,
        distractors: entries.filter((e) => (personal ? e.column === entry.column : true)).map((e) => e.form),
        explanation: `${entry.label}${suffix}: ${entry.form}.`
      });
    }
    return choice(ctx, {
      prompt: sameForm.length > 1 ? 'Welche Bestimmung ist für diese Form möglich?' : 'Bestimme das Pronomen.',
      latin: entry.form,
      context: personal ? 'Personalpronomen' : 'von is, ea, id',
      correct: entry.label,
      distractors: entries.map((e) => e.label).filter((l) => !sameForm.includes(l)),
      explanation: `${entry.form} kann sein: ${sameForm.join(', ')}.`
    });
  },
  assign(ctx) {
    const chosen = ctx.rng.sample(personalEntries(ctx), 5);
    return assignment(ctx, {
      prompt: 'Lege jedes Pronomen auf seine Bestimmung.',
      tilesLatin: true,
      slots: chosen.map((e) => ({ label: e.label, answer: e.form })),
      explanation: shown('ego, tū, nōs, vōs – die Formen lernt man am besten spaltenweise.')
    });
  },
  connect(ctx) {
    const entries = personalEntries(ctx);
    const onlyOnce = entries.filter((e) => entries.filter((o) => o.form === e.form).length === 1);
    return connection(ctx, {
      prompt: 'Verbinde Pronomen und Bestimmung.',
      leftLatin: true,
      pairs: onlyOnce.map((e) => ({ left: e.form, right: e.label })),
      explanation: shown('Diese Formen sind eindeutig – nōs, vōs, mē und tē können dagegen Verschiedenes sein.')
    });
  },
  table(ctx) {
    if (ctx.rng.next() < 0.5) return pronounTables(ctx.data, 'personal')[0];
    return ctx.rng.pick(pronounTables(ctx.data, 'is-ea-id'));
  }
};

// ---------- hic, haec, hoc ----------

function hicEntries(ctx) {
  return byId(ctx.data.pronouns, 'hic').groups.flatMap((group, n) =>
    group.rows.flatMap((row, c) =>
      row.map((form, g) => ({
        form,
        case: CASE_IDS[c],
        number: NUMBER_IDS[n],
        gender: GENDER_IDS[g],
        label: `${caseName(ctx, CASE_IDS[c])} ${group.label} ${GENDER_NAMES[GENDER_IDS[g]]}`
      }))
    )
  );
}

const hicFor = (entries, noun, caseId, number) =>
  entries.find((e) => e.case === caseId && e.number === number && e.gender === noun.gender).form;

// Adjektive nur zu den ausgewählten Nomen, damit die Bedeutungen zusammenpassen.
const agreementNouns = (ctx) =>
  enabledNouns({ ...ctx, data: { ...ctx.data, focus: null, nouns: ctx.data.baseNouns ?? ctx.data.nouns } }).filter((n) => n.id !== 'clamor');

export const hic = {
  mc(ctx) {
    const entries = hicEntries(ctx);
    if (ctx.rng.next() < 0.5) {
      const entry = ctx.rng.pick(entries);
      const valid = entries.filter((e) => e.form === entry.form).map((e) => e.label);
      return choice(ctx, {
        prompt: valid.length > 1 ? 'Welche Bestimmung ist für diese Form möglich?' : 'Bestimme die Form.',
        latin: entry.form,
        context: 'von hic, haec, hoc',
        correct: entry.label,
        distractors: entries.map((e) => e.label).filter((l) => !valid.includes(l)),
        explanation: `${entry.form} kann sein: ${valid.join(', ')}.`
      });
    }
    const { noun, form, number, case: caseId } = pickNounForm(ctx, ctx.rng.pick(agreementNouns(ctx)));
    const correct = hicFor(entries, noun, caseId, number);
    const wanted = determination(ctx, { case: caseId, number });
    return choice(ctx, {
      prompt: `Welche Form von hic passt? (${wanted})`,
      latin: `___ ${form.text}`,
      context: `${lemma(ctx, noun)} (${noun.de})`,
      correct,
      distractors: entries.map((e) => e.form),
      explanation: `${noun.nom} ist ${GENDER_NAMES[noun.gender]}: ${correct} ${form.text}.`
    });
  },
  cloze(ctx) {
    const entries = hicEntries(ctx);
    const { noun, form, number, case: caseId } = pickNounForm(ctx, ctx.rng.pick(agreementNouns(ctx)));
    const answer = hicFor(entries, noun, caseId, number);
    const wanted = determination(ctx, { case: caseId, number });
    return cloze(ctx, {
      prompt: `Setze die passende Form von hic ein (${wanted}, ${GENDER_NAMES[noun.gender]}).`,
      before: '',
      after: ` ${form.text}`,
      answer,
      distractors: entries.map((e) => e.form),
      explanation: `${answer} ${form.text}: ${wanted} ${GENDER_NAMES[noun.gender]}.`
    });
  },
  table: (ctx) => ctx.rng.pick(pronounTables(ctx.data, 'hic'))
};

// ---------- Adjektive ----------

function adjectiveMatch(ctx) {
  const adjective = ctx.rng.pick(ctx.data.focus?.adjectives ?? ctx.data.adjectives);
  const picked = pickNounForm(ctx, ctx.rng.pick(agreementNouns(ctx)));
  const forms = declineAdjective(adjective, ctx.data.declensions);
  const match = forms[picked.noun.gender][picked.number][picked.caseIndex];
  return { adjective, adjForms: forms, match, ...picked };
}

const adjectiveTexts = (forms) => unique(GENDER_IDS.flatMap((g) => textsOf(forms[g])));
const adjectiveLemma = (forms) => `${forms.m.sg[0].text}, ${forms.f.sg[0].text}, ${forms.n.sg[0].text}`;

export const adjektive = {
  mc(ctx) {
    const { adjective, adjForms, match, noun, form, number, case: caseId } = adjectiveMatch(ctx);
    const wanted = determination(ctx, { case: caseId, number });
    const reason = `${noun.nom} ist ${GENDER_NAMES[noun.gender]}, gesucht ist ${wanted}: ${form.text} ${match.text}.`;
    if (ctx.rng.next() < 0.65) {
      return choice(ctx, {
        prompt: `Welche Form von „${adjectiveLemma(adjForms)}“ (${adjective.de}) passt? (${wanted})`,
        latin: `${form.text} ___`,
        context: `${lemma(ctx, noun)} (${noun.de})`,
        correct: match.text,
        distractors: adjectiveTexts(adjForms),
        explanation: reason
      });
    }
    // Umgekehrt: Welches Nomen passt? Nur eine Antwort darf zur Adjektivform passen.
    const fits = (other, text) =>
      analyzeNounForm(text, other, ctx.data.declensions).some(
        (a) => adjForms[other.gender][a.number][CASE_IDS.indexOf(a.case)].text === match.text
      );
    const wrong = [];
    for (const other of ctx.rng.shuffle(agreementNouns(ctx))) {
      const candidate = pickNounForm(ctx, other).form.text;
      if (!fits(other, candidate)) wrong.push(candidate);
      if (wrong.length >= 6) break;
    }
    // Zu wenige Nomen ausgewählt, um genug falsche Antworten zu bilden.
    if (wrong.length < 3) return null;
    return choice(ctx, {
      prompt: `Zu welchem Wort kann „${match.text}“ (${adjective.de}) gehören?`,
      latin: match.text,
      correct: form.text,
      distractors: wrong,
      explanation: reason
    });
  },
  cloze(ctx) {
    const { adjective, adjForms, match, noun, form, number, case: caseId } = adjectiveMatch(ctx);
    if (!endingOf(match)) return null;
    const wanted = determination(ctx, { case: caseId, number });
    const endings = GENDER_IDS.flatMap((g) => [...adjForms[g].sg, ...adjForms[g].pl]).map(endingOf).filter(Boolean);
    return cloze(ctx, {
      prompt: `Ergänze die Endung von „${adjective.nomM}“ (${wanted}).`,
      before: `${form.text} ${withoutEnding(match)}`,
      after: '',
      answer: endingOf(match),
      distractors: endings,
      explanation: `${noun.nom} ist ${GENDER_NAMES[noun.gender]}: ${form.text} ${match.text}.`
    });
  }
};
