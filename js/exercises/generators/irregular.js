// Aufgaben zu den unregelmäßigen Wörtern: gefragt wird genau nach den ausgeschriebenen Formen
// (data/grammar/irregular.json, Pronomen aus pronouns.json). Mit ctx.word nur ein Wort oder eine Gruppe.
import { choice, connection } from '../helpers.js';
import { pronounTables } from '../../grammar/tables.js';
import { tableModel } from '../../grammar/irregular.js';

const TENSES = {
  Präsens: 'praesens',
  Imperfekt: 'imperfekt',
  'Futur I': 'futur1',
  Perfekt: 'perfekt',
  Plusquamperfekt: 'plusquamperfekt',
  'Futur II': 'futur2'
};
const CASES = { Nom: 'Nominativ', Gen: 'Genitiv', Dat: 'Dativ', Akk: 'Akkusativ', Abl: 'Ablativ', Vok: 'Vokativ' };
const PLAIN_COLUMNS = new Set(['Singular', 'Plural', 'maskulin', 'feminin', 'neutrum']);
const EMPTY = '–';

// ---------- Welche Wörter, welche Tabellen ----------

function chosenWords(ctx) {
  const words = ctx.data.irregular.filter((w) => w.group !== 'stammformen');
  const chosen = words.filter((w) => w.id === ctx.word || w.group === ctx.word);
  return chosen.length ? chosen : words;
}

const modelsOf = (ctx, word) => (word.pronoun ? pronounTables(ctx.data, word.pronoun) : word.tables.map(tableModel));

const moodOf = (table) => (table.title.startsWith('Konjunktiv') ? 'sub' : 'ind');
const voiceOf = (table) => (table.title.includes('Passiv') ? 'pass' : 'act');

/** Bei Verben nur die eingestellten Zeiten, Modi und Aktiv/Passiv; kennt das Verb keine davon, die erste. */
function verbTables(ctx, models) {
  const { tenses, moods, voices } = ctx.settings;
  const persons = models.filter((m) => m.corner === 'Person');
  const wanted = persons
    .filter((m) => moods.includes(moodOf(m)) && voices.includes(voiceOf(m)))
    .map((m) => ({ model: m, columns: m.columns.flatMap((name, c) => (tenses.includes(TENSES[name]) ? [c] : [])) }))
    .filter((t) => t.columns.length);
  return wanted.length ? wanted : persons.slice(0, 1).map((model) => ({ model, columns: [0] }));
}

/** Die Tabellen eines Wortes mit den Spalten, die abgefragt werden. */
function practiceTables(ctx, word) {
  const models = modelsOf(ctx, word);
  if (word.group === 'verben') return verbTables(ctx, models);
  return models.map((model) => ({
    model,
    // Die deutsche Bedeutung ist keine Form.
    columns: model.columns.flatMap((name, c) => (name === 'Bedeutung' ? [] : [c]))
  }));
}

function describe(ctx, word, model, row, column) {
  if (model.corner === 'Person') {
    const person = ctx.data.paradigms.persons.find((p) => p.short === row.label);
    return [person.name, column, moodOf(model) === 'sub' ? 'Konjunktiv' : null, voiceOf(model) === 'pass' ? 'Passiv' : null]
      .filter(Boolean)
      .join(' ');
  }
  // Steigerung: die Zeile nennt das Wort, die Spalte die Stufe.
  if (word.id === 'steigerung') return `${column} zu „${row.label}“`;
  const number = /(Singular|Plural)$/.exec(model.title)?.[1];
  const name = CASES[row.label.slice(0, 3)] ?? row.label;
  return PLAIN_COLUMNS.has(column) ? [name, number, column].filter(Boolean).join(' ') : `${name} (${column})`;
}

/** Alle abfragbaren Formen eines Wortes: Text, Zellenmodell und Bestimmung. */
function formsOf(ctx, word) {
  return practiceTables(ctx, word).flatMap(({ model, columns }) =>
    model.rows.flatMap((row) =>
      columns
        .filter((c) => row.cells[c].text !== EMPTY)
        .map((c) => ({ cell: row.cells[c], text: row.cells[c].text, desc: describe(ctx, word, model, row, model.columns[c]) }))
    )
  );
}

const nameOf = (word) => (word.id === 'steigerung' ? 'Steigerung' : `„${word.label}“`);
const anyWord = (ctx) => ctx.rng.pick(chosenWords(ctx));
/** „tulī: 1. Person Singular Perfekt von ferre, ferō, tulī, lātum.“ */
const solved = (word, form) =>
  `${form.text}: ${form.desc}${word.id === 'steigerung' ? '' : ` von ${word.head.replace(/\.$/, '')}`}.`;

// ---------- Fragen ----------

function askForm(ctx) {
  const word = anyWord(ctx);
  const forms = formsOf(ctx, word);
  const wanted = ctx.rng.pick(forms);
  const prompt =
    word.id === 'steigerung' ? `Welche Form ist der ${wanted.desc}?` : `Welche Form ist ${wanted.desc} von ${nameOf(word)}?`;
  let distractors = forms.map((f) => f.text).filter((text) => text !== wanted.text);
  // Wörter mit wenigen verschiedenen Formen bekommen Nachbarn dazu.
  if (new Set(distractors).size < 3) {
    distractors = distractors.concat(formsOf(ctx, ctx.rng.pick(ctx.data.irregular.filter((w) => w.group === word.group && w !== word))).map((f) => f.text));
  }
  return choice(ctx, { prompt, correct: wanted.text, distractors, explanation: solved(word, wanted) });
}

function askParse(ctx) {
  const word = anyWord(ctx);
  const forms = formsOf(ctx, word);
  const wanted = ctx.rng.pick(forms);
  // Mehrdeutige Formen (eius): keine zweite richtige Bestimmung anbieten.
  const distractors = forms.filter((f) => f.text !== wanted.text).map((f) => f.desc);
  if (!distractors.length) return null;
  return choice(ctx, {
    prompt: 'Bestimme die Form.',
    latin: wanted.text,
    context: word.id === 'steigerung' ? undefined : `von ${nameOf(word)}`,
    correct: wanted.desc,
    distractors,
    explanation: solved(word, wanted)
  });
}

/** „Zu welchem Wort gehört tulimus?“ – nur sinnvoll, wenn mehrere Wörter im Spiel sind. */
function askWord(ctx) {
  const words = chosenWords(ctx).filter((w) => w.id !== 'steigerung');
  if (words.length < 4) return null;
  const word = ctx.rng.pick(words);
  const wanted = ctx.rng.pick(formsOf(ctx, word));
  // Kein Wort anbieten, zu dem die Form ebenfalls gehören könnte.
  const others = words.filter(
    (w) => w.group === word.group && !modelsOf(ctx, w).some((m) => m.rows.some((row) => row.cells.some((cell) => cell.text === wanted.text)))
  );
  if (others.length < 2) return null;
  return choice(ctx, {
    prompt: 'Zu welchem Wort gehört diese Form?',
    latin: wanted.text,
    correct: word.label,
    distractors: others.map((w) => w.label),
    explanation: `${wanted.text}: ${wanted.desc} von ${word.head} (${word.de}).`
  });
}

export const formen = {
  mc: (ctx) => ctx.rng.pick([askForm, askForm, askParse, askParse, askWord])(ctx),
  connect(ctx) {
    const word = anyWord(ctx);
    const pairs = formsOf(ctx, word).map((f) => ({ left: f.text, right: f.desc }));
    const question = connection(ctx, {
      prompt: word.id === 'steigerung' ? 'Verbinde die Steigerungsformen.' : `Verbinde die Formen von ${nameOf(word)} mit ihrer Bestimmung.`,
      pairs,
      explanation: `${word.head}: ${word.de}.`
    });
    return question.pairs.length < 3 ? null : question;
  },
  table(ctx) {
    const candidates = chosenWords(ctx).flatMap((word) =>
      practiceTables(ctx, word).flatMap(({ model, columns }) => {
        const chosen = columns.slice(0, 3);
        const rows = model.rows.filter((row) => chosen.every((c) => row.cells[c].text !== EMPTY));
        const distinct = (c) => new Set(rows.map((row) => row.cells[c].text)).size;
        // Zu kleine oder eintönige Tabellen ergeben keine Aufgabe.
        if (rows.length * chosen.length < 5 || !chosen.some((c) => distinct(c) >= 3)) return [];
        return [{ word, model, columns: chosen, rows }];
      })
    );
    const { word, model, columns, rows } = ctx.rng.pick(candidates);
    return {
      title: word.pronoun ? model.title : [word.label, model.title].filter(Boolean).join(' · '),
      corner: model.corner,
      columns: columns.map((c) => model.columns[c]),
      rows: rows.map((row) => ({ label: row.label, cells: columns.map((c) => row.cells[c]) }))
    };
  }
};

// ---------- Stammformen ----------

/** Die Verben der Seite „Stammformen“, bei Bedarf nur die mit Supinum. */
export function principalParts(data) {
  return data.irregular
    .find((w) => w.id === 'stammformen')
    .tables.flatMap((table) =>
      table.rows.map(([infinitive, first, perfect, supine, meaning]) => ({ infinitive, first, perfect, supine, meaning }))
    );
}

const summary = (v) => [v.first, v.infinitive, v.perfect, v.supine === EMPTY ? null : v.supine].filter(Boolean).join(', ');

const PART_QUESTIONS = [
  (v) => ({ prompt: `Wie heißt das Perfekt von „${v.infinitive}“?`, key: 'perfect' }),
  (v) => ({ prompt: 'Zu welchem Verb gehört dieses Perfekt?', latin: v.perfect, key: 'infinitive' }),
  (v) => (v.supine === EMPTY ? null : { prompt: `Wie heißt das Supinum von „${v.infinitive}“?`, key: 'supine' }),
  (v) => ({ prompt: 'Was bedeutet das Verb zu dieser Form?', latin: v.perfect, key: 'meaning' })
];

export const stammformen = {
  mc(ctx) {
    const verbs = principalParts(ctx.data);
    const verb = ctx.rng.pick(verbs);
    const asked = ctx.rng.pick(PART_QUESTIONS)(verb);
    if (!asked) return null;
    const { key, ...question } = asked;
    return choice(ctx, {
      ...question,
      correct: verb[key],
      distractors: verbs.map((v) => v[key]).filter((value) => value !== EMPTY),
      explanation: `${summary(verb)}: ${verb.meaning}.`
    });
  },
  connect(ctx) {
    const right = ctx.rng.pick(['infinitive', 'meaning']);
    return connection(ctx, {
      prompt: right === 'meaning' ? 'Verbinde das Perfekt mit der Bedeutung des Verbs.' : 'Verbinde das Perfekt mit dem Infinitiv.',
      pairs: principalParts(ctx.data).map((v) => ({ left: v.perfect, right: v[right] })),
      explanation: 'Die Perfektstämme muss man mit dem Verb zusammen lernen.'
    });
  },
  table(ctx) {
    const verbs = ctx.rng.sample(principalParts(ctx.data).filter((v) => v.supine !== EMPTY), 5);
    return {
      title: `Stammformen: ${verbs.map((v) => v.infinitive).join(', ')}`,
      corner: 'Infinitiv',
      columns: ['1. Sg.', 'Perfekt', 'Supinum'],
      rows: verbs.map((v) => ({ label: v.infinitive, cells: [v.first, v.perfect, v.supine].map((text) => ({ text })) }))
    };
  }
};
