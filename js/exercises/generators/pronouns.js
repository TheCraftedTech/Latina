// Relativpronomen (mit festen Sätzen aus data/exercises/relative.json) und ille, iste, ipse, idem.
import { byId } from '../../core/data.js';
import { CASE_IDS, NUMBER_IDS } from '../../grammar/nouns.js';
import { pronounTables } from '../../grammar/tables.js';
import { choice, fixedChoice, assignment, connection, cloze, unique } from '../helpers.js';
import { bare } from '../../core/macrons.js';

const GENDER_IDS = ['m', 'f', 'n'];
const GENDER_NAMES = { m: 'maskulin', f: 'feminin', n: 'neutrum' };
const DEMONSTRATIVES = ['ille', 'iste', 'ipse', 'idem'];

const caseName = (ctx, id) => ctx.data.declensions.cases.find((c) => c.id === id).name;
const numberName = (id) => (id === 'sg' ? 'Singular' : 'Plural');

/** Alle Formen eines Pronomens mit ihrer Bestimmung. */
export function pronounForms(data, id) {
  const caseNames = data.declensions.cases.map((c) => c.name);
  return byId(data.pronouns, id).groups.flatMap((group, n) =>
    group.rows.flatMap((row, c) =>
      row.map((form, g) => ({
        form,
        case: CASE_IDS[c],
        number: NUMBER_IDS[n],
        gender: GENDER_IDS[g],
        label: `${caseNames[c]} ${group.label} ${GENDER_NAMES[GENDER_IDS[g]]}`
      }))
    )
  );
}

const sameForm = (entries, form) => entries.filter((e) => e.form === form).map((e) => e.label);

/** „Welche Form?“ oder „Welche Bestimmung?“ zu einem Pronomen. */
function askForm(ctx, id) {
  const entries = pronounForms(ctx.data, id);
  const entry = ctx.rng.pick(entries);
  const name = byId(ctx.data.pronouns, id).title.split(' (')[0];
  const possible = sameForm(entries, entry.form);
  if (ctx.rng.next() < 0.5) {
    return choice(ctx, {
      prompt: `Wie heißt der ${entry.label} von ${name}?`,
      correct: entry.form,
      distractors: entries.map((e) => e.form),
      explanation: `${entry.label} von ${name}: ${entry.form}.`
    });
  }
  return choice(ctx, {
    prompt: possible.length > 1 ? 'Welche Bestimmung ist für diese Form möglich?' : 'Bestimme das Pronomen.',
    latin: entry.form,
    context: `von ${name}`,
    correct: entry.label,
    distractors: entries.map((e) => e.label).filter((label) => !possible.includes(label)),
    explanation: `${entry.form} kann sein: ${possible.join(', ')}.`
  });
}

/** Nur Formen, die es im Paradigma genau einmal gibt. */
const unambiguous = (entries) => entries.filter((e) => sameForm(entries, e.form).length === 1);

function connectForms(ctx, id) {
  return connection(ctx, {
    prompt: 'Verbinde Form und Bestimmung.',
    leftLatin: true,
    pairs: unambiguous(pronounForms(ctx.data, id)).map((e) => ({ left: e.form, right: e.label })),
    explanation: 'Diese Formen sind eindeutig.'
  });
}

function assignForms(ctx, id) {
  const chosen = ctx.rng.sample(unambiguous(pronounForms(ctx.data, id)), 5);
  return assignment(ctx, {
    prompt: 'Lege jede Form auf ihre Bestimmung.',
    tilesLatin: true,
    slots: chosen.map((e) => ({ label: e.label, answer: e.form })),
    explanation: chosen.map((e) => `${e.form}: ${e.label}`).join(' · ')
  });
}

// ---------- Relativpronomen ----------

const sentences = (ctx) => ctx.data.relative.sentences;
const sentenceText = (s, gap = s.answer) => `${s.before} ${gap} ${s.after}`;
const rule = (ctx, s) =>
  `${s.answer}: Genus und Numerus vom Bezugswort ${s.noun} (${GENDER_NAMES[s.gender]}, ${numberName(s.number)}), ` +
  `der Kasus aus dem Relativsatz (${caseName(ctx, s.case)}). ${s.de}`;
// Die Sätze stehen ohne Längenzeichen da, also auch die Antworten – sonst gälte „quō“ neben „quo“.
const allForms = (ctx) => unique(pronounForms(ctx.data, 'qui').map((e) => bare(e.form)));

export const relativ = {
  mc(ctx) {
    const variant = ctx.rng.pick(['fill', 'fill', 'case', 'noun', 'form']);
    if (variant === 'form') return askForm(ctx, 'qui');
    const s = ctx.rng.pick(sentences(ctx));
    if (variant === 'case') {
      return fixedChoice({
        prompt: `In welchem Fall steht „${s.answer}“?`,
        latin: sentenceText(s),
        highlight: s.answer,
        options: CASE_IDS.slice(0, 5).map((id) => caseName(ctx, id)),
        correct: caseName(ctx, s.case),
        explanation: rule(ctx, s)
      });
    }
    if (variant === 'noun') {
      // Andere Wörter des Satzes als falsche Antworten.
      const words = unique(sentenceText(s).split(/[\s,.]+/).filter((w) => w.length > 2 && w !== s.answer && w !== s.noun));
      return choice(ctx, {
        prompt: `Auf welches Wort bezieht sich „${s.answer}“?`,
        latin: sentenceText(s),
        correct: s.noun,
        distractors: words,
        explanation: rule(ctx, s)
      });
    }
    return choice(ctx, {
      prompt: 'Welches Relativpronomen passt?',
      latin: sentenceText(s, '___'),
      context: s.de,
      correct: s.answer,
      distractors: allForms(ctx),
      explanation: rule(ctx, s)
    });
  },
  cloze(ctx) {
    const s = ctx.rng.pick(sentences(ctx));
    return cloze(ctx, {
      prompt: `Ergänze das Relativpronomen. „${s.de}“`,
      before: `${s.before} `,
      after: ` ${s.after}`,
      answer: s.answer,
      distractors: allForms(ctx),
      explanation: rule(ctx, s)
    });
  },
  connect: (ctx) => connectForms(ctx, 'qui'),
  assign: (ctx) => assignForms(ctx, 'qui'),
  table: (ctx) => ctx.rng.pick(pronounTables(ctx.data, 'qui'))
};

// ---------- ille, iste, ipse, idem ----------

export const demonstrativ = {
  mc: (ctx) => askForm(ctx, ctx.rng.pick(DEMONSTRATIVES)),
  connect: (ctx) => connectForms(ctx, ctx.rng.pick(DEMONSTRATIVES)),
  assign: (ctx) => assignForms(ctx, ctx.rng.pick(DEMONSTRATIVES)),
  table: (ctx) => ctx.rng.pick(pronounTables(ctx.data, ctx.rng.pick(DEMONSTRATIVES)))
};
