// Arbeitsblätter zusammenstellen, Vorschau ansehen, drucken oder als PDF speichern.
import { h, clear, chipGroup } from '../ui/dom.js';
import { pageHead } from '../ui/page.js';
import { lessonNotice } from '../ui/lesson-notice.js';
import { icon } from '../ui/icons.js';
import { byId } from '../core/data.js';
import { TOPICS, TYPES, topicById, topicName } from '../exercises/catalog.js';
import { worksheetSections, sheetHead, sectionElements, filledTables, SIZES } from '../print/sheet.js';
import { GENERATOR_KINDS, wordOptions, generatedTables, renderBlock } from './grammar.js';
import { tenseSetting, declensionSetting, wordsetSetting } from './settings.js';

const KINDS = [
  { value: 'uebung', label: 'Übungsblatt' },
  { value: 'tabelle', label: 'Tabelle' },
  { value: 'grammatik', label: 'Grammatikübersicht' }
];

const randomNumber = () => 1 + Math.floor(Math.random() * 9999);
const oneOf = (value, list, fallback) => (list.includes(value) ? value : fallback);

/** Alle Angaben lassen sich auch über die Adresse vorbelegen (für vorbereitete PDFs). */
function initialState(data, query) {
  const exerciseTopic = topicById(query.get('thema'))?.id ?? 'personalendungen';
  const wanted = (query.get('arten') ?? '').split(',').filter((t) => TYPES[t]);
  return {
    kind: oneOf(query.get('art'), KINDS.map((k) => k.value), 'uebung'),
    topic: exerciseTopic,
    types: wanted.length ? wanted : ['mc', 'cloze'],
    size: oneOf(query.get('umfang'), Object.keys(SIZES), 'normal'),
    number: Number(query.get('nummer')) || randomNumber(),
    solutions: query.get('loesung') === '1',
    grammarTopic: byId(data.topics, query.get('thema'))?.id ?? 'personalendungen',
    wordKind: oneOf(query.get('wortart'), GENERATOR_KINDS.map((k) => k.value), 'verb'),
    word: query.get('wort'),
    blank: query.get('leer') === '1'
  };
}

export function render({ data, store }, { query }) {
  const state = initialState(data, query);
  const options = h('div', { class: 'no-print' });
  const sheet = h('div', { class: 'sheet printable' });

  const field = (label, control) => h('div', { class: 'field' }, h('span', {}, label), control);
  const chips = (label, props) => field(label, chipGroup({ label, ...props }));
  const select = (label, value, entries, onchange) => {
    const element = h('select', { onchange: () => onchange(element.value) }, entries.map((e) => h('option', { value: e.value }, e.label)));
    element.value = value;
    return h('label', { class: 'field' }, h('span', {}, label), element);
  };
  const checkbox = (label, key) => {
    const input = h('input', { type: 'checkbox', checked: state[key], onchange: () => { state[key] = input.checked; drawSheet(); } });
    return h('label', { class: 'check' }, input, label);
  };

  function exerciseSheet() {
    const topic = topicById(state.topic);
    const types = state.types.filter((t) => topic.types.includes(t));
    if (!types.length) types.push(topic.types[0]);
    const settings = store.settings;
    const sections = worksheetSections({ topic: state.topic, types, size: state.size, seed: state.number }, data, settings);
    const title = `${topicName(state.topic)} · Blatt ${state.number}`;
    return [
      sheetHead(title),
      sectionElements(sections, false),
      state.solutions
        ? h('div', { class: 'solution-page' }, sheetHead(`Lösungen: ${title}`, { nameLine: false }), sectionElements(sections, true))
        : null
    ];
  }

  function tableSheet() {
    const choices = wordOptions(data, state.wordKind);
    if (!choices.some((c) => c.value === state.word)) state.word = choices[0].value;
    const tables = generatedTables(data, state.wordKind, state.word, store.settings.tenses, store.settings);
    const label = { verb: 'Konjugation', noun: 'Deklination', adjective: 'Deklination', pronoun: 'Pronomen' }[state.wordKind];
    return [
      sheetHead(label, { nameLine: state.blank }),
      filledTables(tables, { blank: state.blank }),
      state.blank && state.solutions
        ? h('div', { class: 'solution-page' }, sheetHead(`Lösungen: ${label}`, { nameLine: false }), filledTables(tables, { blank: false }))
        : null
    ];
  }

  function grammarSheet() {
    const topic = byId(data.topics, state.grammarTopic);
    return [sheetHead(topic.title, { nameLine: false }), h('p', {}, topic.summary), topic.blocks.map((b) => renderBlock(data, b))];
  }

  function drawSheet() {
    const build = { uebung: exerciseSheet, tabelle: tableSheet, grammatik: grammarSheet }[state.kind];
    clear(sheet, build());
  }

  function exerciseOptions() {
    const topic = topicById(state.topic);
    state.types = state.types.filter((t) => topic.types.includes(t));
    if (!state.types.length) state.types = [topic.types[0]];
    return [
      h(
        'div',
        { class: 'form-row' },
        select('Thema', state.topic, TOPICS.map((t) => ({ value: t.id, label: t.title })), (value) => {
          state.topic = value;
          redraw();
        }),
        chips('Umfang', {
          options: [{ value: 'kurz', label: 'Kurz' }, { value: 'normal', label: 'Normal' }, { value: 'lang', label: 'Lang' }],
          selected: state.size,
          onChange: (value) => { state.size = value; drawSheet(); }
        })
      ),
      h(
        'div',
        { class: 'form-row' },
        chips('Aufgabenarten', {
          multiple: true,
          options: topic.types.map((id) => ({ value: id, label: TYPES[id].short })),
          selected: state.types,
          onChange: (values) => {
            state.types = topic.types.filter((t) => values.includes(t));
            drawSheet();
          }
        })
      ),
      h(
        'div',
        { class: 'form-row' },
        checkbox('Lösungsblatt anhängen', 'solutions'),
        h('button', { type: 'button', class: 'button', onclick: () => { state.number = randomNumber(); drawSheet(); } }, icon('refresh'), 'Neue Aufgaben')
      )
    ];
  }

  function tableOptions() {
    const choices = wordOptions(data, state.wordKind);
    if (!choices.some((c) => c.value === state.word)) state.word = choices[0].value;
    return [
      h(
        'div',
        { class: 'form-row' },
        chips('Wortart', {
          options: GENERATOR_KINDS,
          selected: state.wordKind,
          onChange: (value) => { state.wordKind = value; state.word = null; redraw(); }
        }),
        select('Wort', state.word, choices, (value) => { state.word = value; drawSheet(); })
      ),
      h('div', { class: 'form-row' }, checkbox('Leer zum Ausfüllen', 'blank'), checkbox('Lösungsblatt anhängen', 'solutions'))
    ];
  }

  const grammarOptions = () =>
    h(
      'div',
      { class: 'form-row' },
      select('Thema', state.grammarTopic, data.topics.map((t) => ({ value: t.id, label: t.title })), (value) => {
        state.grammarTopic = value;
        drawSheet();
      })
    );

  function redraw() {
    const build = { uebung: exerciseOptions, tabelle: tableOptions, grammatik: grammarOptions }[state.kind];
    clear(options, build());
    drawSheet();
  }

  redraw();

  return h(
    'div',
    {},
    h('div', { class: 'no-print' }, pageHead('Arbeitsblätter', 'Zusammenstellen, Vorschau prüfen, drucken oder im Druckdialog „Als PDF speichern“.'), lessonNotice(data, store, drawSheet)),
    h(
      'div',
      { class: 'sheet-layout' },
      h(
        'div',
        { class: 'sheet-side no-print' },
        h(
          'div',
          { class: 'card section no-print' },
          // Oben, damit der Knopf auch auf niedrigen Bildschirmen ohne Scrollen erreichbar ist.
          h('button', { type: 'button', class: 'button primary big', onclick: () => window.print() }, icon('worksheet'), 'Drucken / Als PDF speichern'),
          h(
            'div',
            { class: 'form-row' },
            chips('Art des Blatts', {
              options: KINDS,
              selected: state.kind,
              onChange: (value) => { state.kind = value; redraw(); }
            })
          ),
          options,
          h(
            'details',
            // Die Chips speichern sofort; danach wird die Vorschau neu gebaut.
            { class: 'advanced', onclick: (e) => { if (e.target.closest('.chip')) drawSheet(); } },
            h('summary', {}, 'Zeitformen, Deklinationen und Wortschatz wählen'),
            tenseSetting(data, store),
            declensionSetting(store),
            wordsetSetting(data, store)
          )
        ),
        h(
          'details',
          { class: 'advanced pdf-list no-print' },
          h('summary', {}, `Fertige PDF-Blätter (${data.pdfs.length})`),
          h(
            'div',
            { class: 'chips' },
            data.pdfs.map((pdf) =>
              h('a', { class: 'chip', href: `assets/pdf/${pdf.file}`, download: pdf.file }, icon('download'), pdf.title)
            )
          )
        )
      ),
      sheet
    )
  );
}
