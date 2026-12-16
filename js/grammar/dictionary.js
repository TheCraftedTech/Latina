// Das große Wörterbuch (data/dictionary/words.json): laden und als Tabellen darstellen.
// Die Formen stehen fertig in den Daten; hier wird nichts gebildet.
import { CASE_IDS, NUMBER_IDS } from './nouns.js';

export const DICTIONARY_PATH = 'data/dictionary/words.json';

export const DICTIONARY_TENSES = [
  { id: 'praesens', name: 'Präsens' },
  { id: 'imperfekt', name: 'Imperfekt' },
  { id: 'perfekt', name: 'Perfekt' },
  { id: 'futur', name: 'Futur I' },
  { id: 'plusquamperfekt', name: 'Plusquamperfekt' },
  { id: 'futur2', name: 'Futur II' }
];

let loading = null;

/** Lädt das Wörterbuch erst, wenn es gebraucht wird, und nur einmal. */
export function loadDictionary() {
  loading ??= fetch(DICTIONARY_PATH)
    .then((response) => {
      if (!response.ok) throw new Error(`${DICTIONARY_PATH}: HTTP ${response.status}`);
      return response.json();
    })
    .catch((error) => {
      loading = null;
      throw error;
    });
  return loading;
}

export const hasTables = (entry) => Boolean(entry.v || entry.t || entry.g);

const cell = (text) => ({ text: text || '–' });
const caseLabel = (data, i) => data.declensions.cases.find((c) => c.id === CASE_IDS[i]).short;
const numberName = (id) => (id === 'sg' ? 'Singular' : 'Plural');

/** Tabellenmodelle zu einem Wort; tenses wählt bei Verben die Zeiten. */
export function dictionaryTables(data, entry, tenses = ['praesens', 'imperfekt', 'perfekt']) {
  const title = `${entry.la} – ${entry.de}`;
  if (entry.v) {
    const columns = DICTIONARY_TENSES.filter((t) => tenses.includes(t.id) && entry.v.t[t.id]);
    if (!columns.length) return [];
    return [
      {
        title,
        corner: 'Person',
        columns: columns.map((t) => t.name),
        rows: data.paradigms.persons.map((person, i) => ({
          label: person.short,
          cells: columns.map((t) => cell(entry.v.t[t.id][i]))
        }))
      }
    ];
  }
  if (entry.t) {
    return [
      {
        title,
        corner: 'Kasus',
        columns: ['Singular', 'Plural'],
        rows: CASE_IDS.map((_, i) => ({ label: caseLabel(data, i), cells: NUMBER_IDS.map((n) => cell(entry.t[n][i])) }))
      }
    ];
  }
  if (!entry.g) return [];
  // Zahlwörter wie „duo“ haben keinen Singular: die leere Tabelle entfällt.
  return NUMBER_IDS.filter((n) => entry.g[n].some((row) => row.some(Boolean))).map((number) => ({
    title: `${title} · ${numberName(number)}`,
    corner: 'Kasus',
    columns: ['maskulin', 'feminin', 'neutrum'],
    rows: CASE_IDS.map((_, i) => ({ label: caseLabel(data, i), cells: entry.g[number][i].map(cell) }))
  }));
}
