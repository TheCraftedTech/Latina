// Stellt eine Übungsrunde aus den Generatoren zusammen (ohne DOM).
import * as verbs from './generators/verbs.js';
import * as nominal from './generators/nominal.js';
import * as syntax from './generators/syntax.js';
import * as participles from './generators/participles.js';
import * as infinitives from './generators/aci.js';
import * as words from './generators/vocabulary.js';
import * as pronouns from './generators/pronouns.js';
import * as participial from './generators/constructions.js';
import * as asking from './generators/questions.js';
import * as irregular from './generators/irregular.js';
import { TOPICS, MIXED, topicById } from './catalog.js';
import { practiceData } from '../core/data.js';

export const GENERATORS = {
  personalendungen: verbs.personalendungen,
  konjugationen: verbs.konjugationen,
  esse: verbs.esse,
  unregelmaessig: verbs.unregelmaessig,
  formen: irregular.formen,
  stammformen: irregular.stammformen,
  deponentien: verbs.deponentien,
  deklinationen: nominal.deklinationen,
  kasus: syntax.kasus,
  pronomen: nominal.pronomen,
  hic: nominal.hic,
  adjektive: nominal.adjektive,
  praepositionen: syntax.praepositionen,
  wortarten: syntax.wortarten,
  satzglieder: syntax.satzglieder,
  partizipien: participles.partizipien,
  aci: infinitives.aci,
  vokabeln: words.vocabulary,
  relativ: pronouns.relativ,
  pcabl: participial.constructions,
  fragen: asking.fragen,
  demonstrativ: pronouns.demonstrativ
};

const TABLE_TYPES = new Set(['table', 'errors', 'build']);
const MIX_WEIGHTS = { mc: 4, cloze: 2, connect: 1, assign: 1, table: 1, errors: 1 };

const TABLE_PROMPTS = {
  table: 'Vervollständige die Tabelle.',
  errors: 'In der Tabelle stecken Fehler. Tippe die falschen Formen an.',
  build: 'Setze die ganze Tabelle zusammen.'
};

const cellKeys = (table) => table.rows.flatMap((row, r) => row.cells.map((_, c) => [r, c]));

/** Macht aus einem Tabellenmodell eine Lücken-, Fehler- oder Bauaufgabe. */
export function tableQuestion(type, table, rng) {
  const question = { type, table, prompt: TABLE_PROMPTS[type], explanation: table.title };
  const all = cellKeys(table);
  const text = ([r, c]) => table.rows[r].cells[c].text;

  if (type === 'errors') {
    const wrong = [];
    for (const [r, c] of rng.shuffle(all)) {
      if (wrong.length >= 3) break;
      // Höchstens ein Fehler je Zeile, damit die Ursprungsform erkennbar bleibt.
      if (wrong.some((w) => w.cell[0] === r)) continue;
      const others = table.rows.map((row) => row.cells[c]).filter((cell) => cell.text !== text([r, c]));
      if (others.length) wrong.push({ cell: [r, c], shown: rng.pick(others), correct: text([r, c]) });
    }
    question.errors = wrong.map(({ cell, shown, correct }) => ({ cell, shown: shown.text, correct }));
    question.shown = {
      ...table,
      rows: table.rows.map((row, r) => ({
        ...row,
        cells: row.cells.map((cell, c) => wrong.find((w) => w.cell[0] === r && w.cell[1] === c)?.shown ?? cell)
      }))
    };
    return question;
  }

  const count = type === 'build' ? all.length : Math.min(10, Math.ceil(all.length / 2));
  const chosen = new Set(rng.sample(all, count).map(String));
  question.blanks = all.filter((key) => chosen.has(String(key)));
  question.tiles = rng.shuffle(question.blanks.map(text));
  return question;
}

function generate(topic, type, ctx) {
  const generators = GENERATORS[topic];
  if (TABLE_TYPES.has(type)) return tableQuestion(type, generators.table(ctx), ctx.rng);
  return generators[type](ctx);
}

/** Inhaltlicher Schlüssel, um Wiederholungen in einer Runde zu vermeiden. */
export function questionKey(q) {
  if (q.table) return `${q.type}|${q.table.title}`;
  if (q.type === 'mc') return `mc|${q.prompt}|${q.latin}|${q.context}|${q.options[q.answer]}`;
  if (q.type === 'cloze') return `cloze|${q.prompt}|${q.before}|${q.after}|${q.answer}`;
  const pairs = q.type === 'assign' ? q.slots.map((s) => `${s.label}=${s.answer}`) : q.pairs.map((p) => `${p.left}=${p.right}`);
  return `${q.type}|${pairs.sort().join(';')}`;
}

/** Sichtbare Lösung einer Einzelfrage; null bei Aufgaben mit mehreren Lösungen. */
export function solutionText(q) {
  if (q.type === 'cloze') return q.answer;
  if (q.type === 'mc') return q.options[q.answer];
  return null;
}

/** Ergäbe das Einfügen an dieser Stelle dreimal dieselbe Lösung nacheinander? */
function makesTriple(list, at, question) {
  const near = [...list.slice(Math.max(0, at - 2), at), question, ...list.slice(at, at + 2)].map(solutionText);
  return near.some((value, i) => i > 1 && value !== null && near[i - 1] === value && near[i - 2] === value);
}

/** Ordnet so um, dass dieselbe Lösung nicht dreimal direkt nacheinander kommt. */
export function spreadSolutions(questions) {
  const ordered = [];
  const waiting = [];
  for (const question of questions) {
    (makesTriple(ordered, ordered.length, question) ? waiting : ordered).push(question);
  }
  for (const question of waiting) {
    let at = ordered.length;
    while (at >= 0 && makesTriple(ordered, at, question)) at -= 1;
    ordered.splice(at < 0 ? ordered.length : at, 0, question);
  }
  return ordered;
}

/** Reihenfolge der Übungsarten im gemischten Modus. */
function mixedPlan(available, count, rng) {
  const bag = available.flatMap((type) => Array(MIX_WEIGHTS[type] ?? 0).fill(type));
  const plan = [];
  let pool = [];
  while (plan.length < count) {
    if (!pool.length) pool = rng.shuffle(bag);
    plan.push(pool.pop());
  }
  return plan;
}

export function resolveSelection(topicId, type) {
  const topic = topicById(topicId) ?? topicById('personalendungen');
  const chosen = type === MIXED.id || topic.types.includes(type) ? type : MIXED.id;
  return { topic, type: chosen };
}

export function buildSession({ topic: topicId, type: wanted, count, word = null }, data, settings, rng) {
  const { topic, type } = resolveSelection(topicId, wanted);
  const tenses = settings.tenses?.length ? settings.tenses : ['praesens'];
  const declensions = settings.declensions?.length ? settings.declensions : ['a', 'o', 'kons'];
  const voices = settings.voices?.length ? settings.voices : ['act'];
  const moods = settings.moods?.length ? settings.moods : ['ind'];
  const ctx = { data: practiceData(data, settings), settings: { ...settings, tenses, voices, moods, declensions }, rng, word };

  const plan = type === MIXED.id ? mixedPlan(topic.types, count, rng) : Array(count).fill(type);
  const seen = new Set();
  const questions = [];

  for (const questionType of plan) {
    let fallback = null;
    let repeat = null;
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const candidates =
        topic.id === 'alles'
          ? TOPICS.filter((t) => t.id !== 'alles' && !t.advanced && t.types.includes(questionType)).map((t) => t.id)
          : [topic.id];
      const source = rng.pick(candidates);
      const question = generate(source, questionType, ctx);
      if (!question) continue;
      question.topic = source;
      const key = questionKey(question);
      // Ist der Vorrat erschöpft, darf sich etwas wiederholen – möglichst nicht direkt hintereinander.
      repeat = question;
      if (!questions.length || questionKey(questions.at(-1)) !== key) fallback = question;
      if (seen.has(key)) continue;
      seen.add(key);
      fallback = question;
      break;
    }
    if (fallback ?? repeat) questions.push(fallback ?? repeat);
  }
  return spreadSolutions(questions);
}
