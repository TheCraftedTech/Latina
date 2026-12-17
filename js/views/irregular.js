// „Unregelmäßige Wörter“: alle Formen fest ausgeschrieben (data/grammar/irregular.json,
// Pronomen aus data/pronouns/pronouns.json).
import { h, clear, latin } from '../ui/dom.js';
import { pageHead } from '../ui/page.js';
import { icon } from '../ui/icons.js';
import { tableElement } from '../ui/table.js';
import { pronounTables } from '../grammar/tables.js';

const OVERVIEW = 'blick';
const ALL = 'alle';
const STEMS = 'stammformen';
const PATH = '#/grammatik/unregelmaessig';

const GROUPS = [
  ['verben', 'Verben'],
  ['pronomen', 'Pronomen'],
  ['nomen', 'Nomen'],
  ['adjektive', 'Adjektive und Zahlen']
];

// „Auf einen Blick“: diese Verben nebeneinander, je Zeit eine Tabelle.
const OVERVIEW_VERBS = ['esse', 'posse', 'ire', 'ferre', 'velle', 'nolle', 'malle', 'fieri'];
const OVERVIEW_TABLES = [
  ['Präsens', 'Indikativ · Aktiv · Präsensstamm', 'Präsens'],
  ['Imperfekt', 'Indikativ · Aktiv · Präsensstamm', 'Imperfekt'],
  ['Futur I', 'Indikativ · Aktiv · Präsensstamm', 'Futur I'],
  ['Konjunktiv Präsens', 'Konjunktiv · Aktiv', 'Präsens'],
  ['Konjunktiv Imperfekt', 'Konjunktiv · Aktiv', 'Imperfekt'],
  ['Perfekt', 'Indikativ · Aktiv · Perfektstamm', 'Perfekt']
];

/** „fer|unt“ → Form mit hervorgehobener Endung. */
export function cellOf(packed) {
  const [start, ending] = packed.split('|');
  if (ending === undefined) return { text: packed };
  return { text: start + ending, segments: [{ text: start, kind: 'stem' }, { text: ending, kind: 'ending' }] };
}

export const tableModel = ({ title, corner, columns, rows }) => ({
  title,
  corner,
  columns,
  rows: rows.map(([label, ...cells]) => ({ label, cells: cells.map(cellOf) }))
});

/** Die Übersicht wird aus den ausgeschriebenen Tabellen der einzelnen Verben zusammengesetzt. */
export function overviewTables(words) {
  const verbs = OVERVIEW_VERBS.map((id) => words.find((w) => w.id === id));
  return OVERVIEW_TABLES.map(([title, source, column]) => {
    const columns = verbs.map((verb) => {
      const table = verb.tables.find((t) => t.title === source);
      const at = table.columns.indexOf(column) + 1;
      return table.rows.map((row) => row[at]);
    });
    return tableModel({
      title,
      corner: 'Person',
      columns: verbs.map((v) => v.label),
      rows: ['1. Sg.', '2. Sg.', '3. Sg.', '1. Pl.', '2. Pl.', '3. Pl.'].map((label, i) => [label, ...columns.map((c) => c[i])])
    });
  });
}

/** Verdeckte Form: antippen deckt sie auf; auf Papier bleibt eine Zeile zum Ausfüllen. */
const covered = (cell) =>
  h('button', {
    type: 'button',
    class: 'cover',
    'aria-label': 'Form aufdecken',
    onclick: (event) => event.currentTarget.replaceWith(latin(cell))
  });

/** Deutsche Spalten nicht als Latein auszeichnen. Breite Tabellen bekommen eine eigene Zeile. */
function show(model, hide) {
  const node = tableElement(model, {
    renderCell: (cell, r, c) => {
      if (model.columns[c] === 'Bedeutung') return cell.text;
      return hide && cell.text !== '–' ? covered(cell) : latin(cell);
    }
  });
  if (model.columns.includes('Bedeutung')) node.classList.add('wide');
  return node;
}

function wordSection(data, word, hide, buttons) {
  const models = word.pronoun ? pronounTables(data, word.pronoun) : word.tables.map(tableModel);
  return h(
    'section',
    { class: 'irregular-word' },
    h('h2', { class: 'word-title latin', lang: 'la' }, word.head),
    h('p', { class: 'word-facts' }, word.de),
    h('p', { class: 'irregular-note' }, word.note),
    h(
      'div',
      { class: 'button-row no-print' },
      word.practice
        ? h('a', { class: 'button', href: `#/unterricht?thema=${word.practice}` }, icon('play'), 'Dazu üben')
        : null,
      buttons
    ),
    h('div', { class: 'form-tables' }, models.map((model) => show(model, hide)))
  );
}

const printButton = () =>
  h('button', { type: 'button', class: 'button', onclick: () => window.print() }, icon('worksheet'), 'Drucken / PDF');

// Die obere Zeile: eine Ansicht oder eine Wortgruppe; darunter nur die Wörter dieser Gruppe.
const TABS = [[OVERVIEW, 'Auf einen Blick'], ...GROUPS, [STEMS, 'Stammformen'], [ALL, 'Alles zum Drucken']];

export function render(ctx, { query }) {
  const { data } = ctx;
  const words = data.irregular;
  const byWord = (id) => words.find((w) => w.id === id);
  const known = (id) => id === OVERVIEW || id === ALL || Boolean(byWord(id));
  let selected = known(query.get('wort')) ? query.get('wort') : OVERVIEW;
  let hide = false;
  const output = h('div', { class: 'printable', 'aria-live': 'polite' });
  const tabRow = h('div', { class: 'chips', role: 'group', 'aria-label': 'Wortgruppen' });
  const wordRow = h('div', { class: 'chips irregular-words', role: 'group', 'aria-label': 'Wörter' });

  const chip = (label, pressed, onclick, isLatin = false) =>
    h('button', { type: 'button', class: isLatin ? 'chip latin' : 'chip', 'aria-pressed': String(pressed), onclick }, label);

  /** Zu welcher Schaltfläche der oberen Zeile gehört die Auswahl? */
  const tabOf = (id) => (id === OVERVIEW || id === ALL || id === STEMS ? id : byWord(id).group);
  const firstOf = (tab) => words.find((w) => w.group === tab)?.id ?? tab;

  function draw() {
    const tab = tabOf(selected);
    clear(tabRow, TABS.map(([id, label]) => chip(label, id === tab, () => choose(id === STEMS ? id : firstOf(id)))));
    const list = GROUPS.some(([id]) => id === tab) ? words.filter((w) => w.group === tab) : [];
    wordRow.hidden = !list.length;
    clear(wordRow, list.map((w) => chip(w.label, w.id === selected, () => choose(w.id), true)));

    const tools = () => [coverButton(), printButton()];
    const overview = () =>
      h(
        'section',
        {},
        h('h2', {}, 'Auf einen Blick'),
        selected === ALL ? null : h('div', { class: 'button-row no-print' }, tools()),
        h('div', { class: 'overview-tables' }, overviewTables(words).map((model) => show(model, hide)))
      );
    if (selected === OVERVIEW) clear(output, overview());
    else if (selected === ALL) {
      clear(output, h('div', { class: 'button-row no-print' }, tools()), overview(), words.map((w) => wordSection(data, w, hide)));
    } else clear(output, wordSection(data, byWord(selected), hide, tools()));
  }

  const coverButton = () =>
    h(
      'button',
      {
        type: 'button',
        class: 'button cover-toggle',
        onclick: () => {
          hide = !hide;
          draw();
          output.querySelector('.cover-toggle')?.focus({ preventScroll: true });
        }
      },
      hide ? 'Alle Formen aufdecken' : 'Formen verdecken'
    );

  function choose(id) {
    selected = id;
    // Die Adresse folgt der Auswahl, damit man genau dieses Wort teilen kann.
    history.replaceState(null, '', id === OVERVIEW ? PATH : `${PATH}?wort=${id}`);
    draw();
  }

  draw();
  return h(
    'div',
    {},
    h('p', { class: 'no-print' }, h('a', { href: '#/grammatik' }, 'Alle Themen')),
    pageHead('Unregelmäßige Wörter', 'Alle Formen fest ausgeschrieben – zum Zeigen, Nachschlagen und Drucken.'),
    h('div', { class: 'irregular-menu no-print' }, tabRow, wordRow),
    output
  );
}
