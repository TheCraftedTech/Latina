// Regeln der Tafelaktionen ohne DOM: Quizwand, Sortierkisten, Auslosen.
import { practiceData } from '../core/data.js';
import { buildSession } from '../exercises/session.js';
import { TOPICS } from '../exercises/catalog.js';
import { createRandom } from '../core/random.js';
import { conjugate, principalParts, isIrregular, BASIC_TENSES, TENSE_IDS } from '../grammar/verbs.js';
import { decline } from '../grammar/nouns.js';
import { DECLENSION_TYPES } from '../exercises/generators/nominal.js';

export const POINTS = [100, 200, 300, 400];
export const MAX_CATEGORIES = 5;

/** Themen, die es als Spalte der Quizwand geben kann. */
export const quizTopics = () => TOPICS.filter((t) => t.types.includes('mc') && t.id !== 'alles');

/** Die unteren Felder sind schwerer: dort wird ergänzt, zugeordnet oder verbunden. */
export function quizBoard(categories, data, settings, seed) {
  return categories.map((id, column) => {
    const topic = TOPICS.find((t) => t.id === id);
    const hard = ['cloze', 'assign', 'connect'].find((type) => topic.types.includes(type)) ?? 'mc';
    const session = (type, offset) => buildSession({ topic: id, type, count: 2 }, data, settings, createRandom(seed + column * 101 + offset));
    const questions = [...session('mc', 0), ...session(hard, 50)];
    return { topic: id, title: topic.title, tiles: POINTS.map((points, row) => ({ points, question: questions[row] })) };
  });
}

/** Richtige Antwort gibt die Punkte; danach ist in jedem Fall das nächste Team dran. */
export function quizMove({ scores, turn }, correct, points) {
  return {
    scores: scores.map((score, team) => (team === turn && correct ? score + points : score)),
    turn: (turn + 1) % scores.length
  };
}

export const leaders = (scores) => scores.flatMap((score, team) => (score === Math.max(...scores) ? [team] : []));

// ---------- Sortierkisten ----------

export const SORT_KINDS = [
  { value: 'deklination', label: 'Deklinationen' },
  { value: 'konjugation', label: 'Konjugationen' },
  { value: 'genus', label: 'Genus' },
  { value: 'zeit', label: 'Zeitformen' },
  { value: 'wortart', label: 'Wortarten' }
];

const DECLENSION_BOXES = { a: 'a-Deklination', o: 'o-Deklination', kons: 'konsonantisch', i: 'i und gemischt', u: 'u-Deklination', e: 'e-Deklination' };
const CONJUGATION_BOXES = { a: 'a-Konjugation', e: 'e-Konjugation', kons: 'konsonantisch', i: 'i-Konjugation', gemischt: 'gemischt' };
const GENDER_BOXES = { m: 'maskulin', f: 'feminin', n: 'neutrum' };

/** Höchstens count Karten, reihum aus jeder Kiste, damit keine leer bleibt. */
function spread(rng, groups, count) {
  const queues = groups.map((group) => rng.shuffle(group));
  const chosen = [];
  const seen = new Set();
  while (chosen.length < count && queues.some((q) => q.length)) {
    for (const queue of queues) {
      const item = queue.pop();
      if (!item || seen.has(item.text) || chosen.length >= count) continue;
      seen.add(item.text);
      chosen.push(item);
    }
  }
  return rng.shuffle(chosen).map((item, id) => ({ ...item, id }));
}

const byBox = (boxes, items) => boxes.map((box) => items.filter((item) => item.box === box.id));
const toBoxes = (names) => Object.entries(names).map(([id, name]) => ({ id, name }));

/** Bei einer Lektion deren Wörter, ergänzt um die übrigen. */
const prefer = (focus, all) => (focus ? [...focus, ...all.filter((w) => !focus.includes(w))] : all);

export function sortRound(kind, all, settings, rng, count = 12) {
  const data = practiceData(all, settings);
  const verbs = data.verbs.filter((v) => !isIrregular(v));
  let boxes;
  let items;
  if (kind === 'deklination') {
    boxes = toBoxes(DECLENSION_BOXES);
    items = data.nouns.flatMap((noun) => {
      let box = Object.keys(DECLENSION_TYPES).find((id) => DECLENSION_TYPES[id].includes(noun.type));
      // Die i-Stämme kommen erst dazu, wenn sie in den Einstellungen angehakt sind.
      if (box === 'i' && !settings.declensions?.includes('i')) box = null;
      return box ? [{ box, text: `${noun.nom}, ${decline(noun, data.declensions).sg[1].text}` }] : [];
    });
  } else if (kind === 'konjugation') {
    boxes = toBoxes(CONJUGATION_BOXES);
    items = verbs.map((verb) => ({ box: verb.conjugation, text: principalParts(verb, data.paradigms) }));
  } else if (kind === 'genus') {
    boxes = toBoxes(GENDER_BOXES);
    items = data.nouns.map((noun) => ({ box: noun.gender, text: noun.nom }));
  } else if (kind === 'zeit') {
    const enabled = TENSE_IDS.filter((t) => settings.tenses?.includes(t));
    const tenses = enabled.length > 1 ? enabled : BASIC_TENSES;
    boxes = tenses.map((id) => ({ id, name: data.paradigms.tenses.find((t) => t.id === id).name }));
    items = prefer(data.focus?.verbs, verbs).slice(0, 40).flatMap((verb) => {
      const forms = tenses.map((tense) => conjugate(verb, data.paradigms, tense).map((f) => f.text));
      return forms.flatMap((list, t) =>
        list
          // venit kann Präsens oder Perfekt sein: solche Formen gehören in keine Kiste.
          .filter((text) => forms.every((other, o) => o === t || !other.includes(text)))
          .map((text) => ({ box: tenses[t], text }))
      );
    });
  } else {
    const { words, wordClasses } = data.vocabulary;
    boxes = wordClasses.filter((c) => words.some((w) => w.class === c.id)).map((c) => ({ id: c.id, name: c.name }));
    items = words.map((word) => ({ box: word.class, text: word.la }));
  }
  const chosen = spread(rng, byBox(boxes, items), count);
  return { boxes: boxes.filter((box) => items.some((item) => item.box === box.id)), items: chosen };
}

// ---------- Wer ist dran? ----------

export const parseNames = (text) => [...new Set(String(text).split(/[\n,;]+/).map((n) => n.trim()).filter(Boolean))].slice(0, 60);

/** Zieht einen Namen; erst wenn alle dran waren, beginnt es von vorn. */
export function drawName(names, drawn, rng) {
  const open = names.filter((name) => !drawn.includes(name));
  const pool = open.length ? open : names;
  if (!pool.length) return { name: null, drawn: [] };
  const name = rng.pick(pool);
  return { name, drawn: open.length ? [...drawn.filter((n) => names.includes(n)), name] : [name] };
}
