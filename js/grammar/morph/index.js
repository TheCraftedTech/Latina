// Einstieg in die Formen-Maschine: ein Wort (Stammformen) hinein, alle Formen heraus.
import { conjugateVerb } from './verb.js';
import { MACRONS, hasMarks } from '../../core/macrons.js';
import { declineNoun, declineAdjectiveForms, compare } from './nominal.js';

export { conjugateVerb, declineNoun, declineAdjectiveForms, compare };

// Pronomen mit Stammformen (meus, noster …) werden wie Adjektive dekliniert.
const TYPES = { Verb: 'verb', Nomen: 'noun', Adjektiv: 'adjective', Pronomen: 'adjective' };

/**
 * Wörterbucheintrag { k, pp, gender?, np?, fs?, pl? } oder eigene Eingabe
 * { type, pp, gender? } in alle Formen umsetzen.
 */
export function lexemeForms(entry, { marks = MACRONS && (Boolean(entry.mpp) || entry.pp.some(hasMarks)) } = {}) {
  // Mit Längenzeichen: die markierten Stammformen (mpp) und Ausnahmen (mx).
  const marked = marks && entry.mpp;
  const source = marked ? { ...entry, pp: entry.mpp, x: entry.mx, fs: entry.mfs ?? entry.fs } : entry;
  const result = regularForms(source, marks);
  return source.x ? withExceptions(result, source.x) : result;
}

const INFINITIVES = ['present.active', 'perfect.active', 'future.active', 'present.passive', 'perfect.passive', 'future.passive'];

/**
 * Ausnahmen eines einzelnen Wortes einsetzen: { „ind.act.praesens.1“: „queo“, „sg.3“: „-“ }.
 * „-“ heißt: diese Form gibt es nicht. Verbpersonen zählen ab 1, alle anderen Zellen ab 0.
 */
function withExceptions(result, exceptions) {
  const touched = new Set();
  // Vor dem Ändern kopieren: manche Reihen gehören den festen Tabellen der Maschine.
  const own = (holder, key) => {
    if (!touched.has(holder[key])) {
      holder[key] = holder[key].slice();
      touched.add(holder[key]);
    }
    return holder[key];
  };
  for (const [label, form] of Object.entries(exceptions)) {
    const path = label.split('.');
    const cell = (empty) => (form === '-' ? null : [form, ...empty]);
    if (result.type === 'noun') {
      own(result.table, path[0])[Number(path[1])] = cell(['']);
    } else if (result.type === 'adjective') {
      own(result.forms[path[0]], path[1])[Number(path[2])] = cell(['']);
    } else {
      let key = label.slice(0, label.lastIndexOf('.'));
      let index = Number(path.at(-1));
      if (path[0] === 'ind' || path[0] === 'sub') index -= 1;
      if (path[0] === 'inf') {
        key = 'inf';
        index = INFINITIVES.indexOf(`${path[1]}.${path[2]}`);
      }
      own(result.forms, key)[index] = cell(['', '', '']);
    }
  }
  return result;
}

function regularForms(entry, marks) {
  const type = entry.type ?? TYPES[entry.k];
  if (type === 'verb') {
    const [p1, inf, perf, sup] = entry.pp;
    const result = conjugateVerb({ p1, inf, perf, sup }, { noPassive: Boolean(entry.np), futureStem: entry.fs, marks });
    return { type, ...result };
  }
  if (type === 'noun') {
    const [nom, gen] = entry.pp;
    const proper = /^[A-Z]/.test(nom);
    return { type, table: declineNoun(nom, gen, (entry.gender ?? '').charAt(0), { proper, marks }) };
  }
  if (type === 'adjective') {
    return { type, forms: declineAdjectiveForms(entry.pp, { marks }), comparison: compare(entry.pp, { marks }) };
  }
  throw new Error(`Für diese Wortart gibt es keine Formen: ${entry.k ?? entry.type}`);
}
