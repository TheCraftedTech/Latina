// Papierfassung der Aufgaben, wahlweise mit Lösungen.
import { h } from '../ui/dom.js';
import { tableElement } from '../ui/table.js';
import { TYPES } from '../exercises/catalog.js';
import { buildSession } from '../exercises/session.js';
import { createRandom } from '../core/random.js';

/** Aufgaben je Übungsart auf einem Blatt normalen Umfangs. */
const PER_SHEET = { mc: 6, cloze: 8, assign: 1, connect: 1, table: 1, errors: 1, build: 1 };
export const SIZES = { kurz: 0.5, normal: 1, lang: 1.5 };

const HEADINGS = {
  mc: 'Kreuze die richtige Antwort an.',
  cloze: 'Ergänze die Lücken.',
  assign: 'Ordne zu.',
  connect: 'Verbinde, was zusammengehört.',
  table: 'Vervollständige die Tabelle.',
  errors: 'Finde die Fehler: Streiche sie durch und schreibe die richtige Form daneben.',
  build: 'Trage alle Formen in die leere Tabelle ein.'
};

export function worksheetSections({ topic, types, size, seed }, data, settings) {
  return types.map((type, i) => {
    const count = Math.max(1, Math.round(PER_SHEET[type] * (SIZES[size] ?? 1)));
    const questions = buildSession({ topic, type, count }, data, settings, createRandom(seed + i * 101));
    return { type, questions };
  });
}

export function sheetHead(title, { nameLine = true } = {}) {
  return h(
    'header',
    { class: 'sheet-head' },
    h('p', { class: 'sheet-brand' }, 'Latina'),
    h('h2', {}, title),
    nameLine ? h('p', { class: 'sheet-name' }, h('span', {}, 'Name:'), h('span', {}, 'Klasse:'), h('span', {}, 'Datum:')) : null
  );
}

const blankLine = () => h('span', { class: 'write-line' });
const answer = (text) => h('b', { class: 'filled-in' }, text);
const bank = (words) => h('p', { class: 'sheet-bank' }, 'Zur Auswahl: ', words.join('  ·  '));

const RENDER = {
  mc(q, solved) {
    return [
      h('p', {}, q.prompt, ' ', q.latin ? h('strong', { class: 'latin' }, q.latin) : null),
      q.context ? h('p', { class: 'sheet-context' }, q.context) : null,
      h(
        'ul',
        { class: 'sheet-options' },
        q.options.map((option, i) => {
          const marked = solved && i === q.answer;
          return h('li', { class: marked ? 'marked' : '' }, h('span', { class: 'box' }, marked ? '✕' : ''), option);
        })
      )
    ];
  },
  cloze(q, solved) {
    return [
      h('p', {}, q.prompt),
      h('p', { class: 'sheet-gap latin' }, q.before, solved ? answer(q.answer) : blankLine(), q.after)
    ];
  },
  assign(q, solved) {
    return [
      h('p', {}, q.prompt, q.context ? h('strong', { class: 'latin' }, ` ${q.context}`) : null),
      h(
        'table',
        { class: 'sheet-pairs' },
        h('tbody', {}, q.slots.map((s) => h('tr', {}, h('th', {}, s.label), h('td', {}, solved ? answer(s.answer) : null))))
      ),
      solved ? null : bank([...q.tiles].sort((a, b) => a.localeCompare(b, 'de')))
    ];
  },
  connect(q, solved) {
    const solution = new Map(q.pairs.map((p) => [p.left, p.right]));
    const head = h('p', {}, q.prompt, q.context ? h('strong', { class: 'latin' }, ` ${q.context}`) : null);
    if (solved) {
      return [
        head,
        h('table', { class: 'sheet-pairs' }, h('tbody', {}, q.left.map((l) => h('tr', {}, h('th', {}, l), h('td', {}, answer(solution.get(l)))))))
      ];
    }
    return [
      head,
      h(
        'div',
        { class: 'sheet-matching' },
        h('ul', {}, q.left.map((text) => h('li', {}, text, h('i')))),
        h('ul', {}, q.right.map((text) => h('li', {}, h('i'), text)))
      )
    ];
  },
  table: (q, solved) => tableSheet(q, solved),
  build: (q, solved) => tableSheet(q, solved),
  errors(q, solved) {
    const errors = new Map(q.errors.map((e) => [String(e.cell), e]));
    return [
      h('p', {}, `${q.errors.length} Formen sind falsch.`),
      tableElement(q.shown, {
        renderCell(cell, r, c) {
          const error = solved && errors.get(String([r, c]));
          return error ? [h('s', {}, error.shown), ' ', answer(error.correct)] : cell.text;
        }
      })
    ];
  }
};

function tableSheet(q, solved) {
  const blank = new Set(q.blanks.map(String));
  return [
    tableElement(q.table, {
      renderCell(cell, r, c) {
        if (!blank.has(String([r, c]))) return cell.text;
        return solved ? answer(cell.text) : '';
      }
    }),
    !solved && q.type === 'table' ? bank([...q.tiles].sort((a, b) => a.localeCompare(b, 'de'))) : null
  ];
}

export function sectionElements(sections, solved) {
  return sections.map((section, i) =>
    h(
      'section',
      { class: 'sheet-section' },
      h('h3', {}, `Aufgabe ${i + 1} (${TYPES[section.type].short}): ${HEADINGS[section.type]}`),
      h(
        'ol',
        { class: `sheet-questions sheet-${section.type}` },
        section.questions.map((q) => h('li', {}, RENDER[q.type](q, solved)))
      )
    )
  );
}

/** Leere oder ausgefüllte Grammatiktabellen. */
export function filledTables(tables, { blank }) {
  return tables.map((model) =>
    tableElement(model, { renderCell: (cell) => (blank ? '' : h('span', { class: 'latin' }, cell.text)) })
  );
}
