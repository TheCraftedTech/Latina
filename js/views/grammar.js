import { h, clear, chipGroup } from '../ui/dom.js';
import { pageHead } from '../ui/page.js';
import { icon } from '../ui/icons.js';
import { tableElement } from '../ui/table.js';
import { byId } from '../core/data.js';
import { buildTables, staticTable, verbTable, nounTable, adjectiveTables, pronounTables } from '../grammar/tables.js';
import { principalParts } from '../grammar/verbs.js';
import { buildLexicon, searchLexicon } from '../grammar/lexicon.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI'];
const PROSE_KINDS = new Set(['cases', 'prepositions', 'roles']);

export function renderBlock(data, block) {
  switch (block.type) {
    case 'h':
      return h('h2', {}, block.text);
    case 'p':
      return h('p', {}, block.text);
    case 'tip':
      return h('p', { class: 'tip' }, block.text);
    case 'list':
      return h(block.ordered ? 'ol' : 'ul', {}, block.items.map((item) => h('li', {}, item)));
    case 'examples':
      return h(
        'ul',
        { class: 'examples' },
        block.items.map((ex) => h('li', {}, h('span', { class: 'latin', lang: 'la' }, ex.la), h('span', {}, ex.de)))
      );
    case 'table': {
      if (!block.source) return tableElement(staticTable(block));
      const prose = PROSE_KINDS.has(block.source.kind);
      return buildTables(data, block.source).map((model) => tableElement(model, { prose }));
    }
    default:
      return null;
  }
}

function printButton() {
  return h('button', { type: 'button', class: 'button', onclick: () => window.print() }, icon('worksheet'), 'Drucken / PDF');
}

function index(data) {
  return h(
    'div',
    {},
    pageHead('Grammatik', 'Nachschlagen, zeigen, erklären – für den Anfangsunterricht.'),
    h(
      'ul',
      { class: 'topic-list' },
      data.topics.map((topic, i) =>
        h(
          'li',
          {},
          h(
            'a',
            { class: 'link-card', href: `#/grammatik/${topic.id}` },
            h('b', { class: 'numeral' }, ROMAN[i]),
            h('div', {}, h('strong', {}, topic.title), h('span', {}, topic.summary))
          )
        )
      )
    ),
    h('h2', {}, 'Wörter und Formen'),
    h('p', {}, 'Ein Wort oder eine Form nachschlagen, oder eine einzelne Tabelle erzeugen und drucken.'),
    h(
      'div',
      { class: 'button-row' },
      h('a', { class: 'button', href: '#/grammatik/woerter' }, 'Wörterliste'),
      h('a', { class: 'button', href: '#/grammatik/tabellen' }, 'Tabellengenerator')
    )
  );
}

function topicPage(data, topic, position) {
  const previous = data.topics[position - 1];
  const next = data.topics[position + 1];
  return h(
    'article',
    { class: 'printable' },
    h('p', { class: 'no-print' }, h('a', { href: '#/grammatik' }, 'Alle Themen')),
    pageHead(`${ROMAN[position]}. ${topic.title}`, topic.summary),
    h(
      'div',
      { class: 'button-row section no-print' },
      topic.practice
        ? h('a', { class: 'button primary', href: `#/unterricht?thema=${topic.practice}` }, icon('play'), 'Dazu üben')
        : null,
      printButton()
    ),
    topic.blocks.map((block) => renderBlock(data, block)),
    h(
      'nav',
      { class: 'button-row no-print', 'aria-label': 'Weitere Themen', style: 'justify-content: space-between' },
      previous ? h('a', { class: 'button', href: `#/grammatik/${previous.id}` }, icon('back'), previous.title) : h('span'),
      next ? h('a', { class: 'button', href: `#/grammatik/${next.id}` }, next.title, icon('next')) : h('span')
    )
  );
}

function wordRow({ entry, analyses }) {
  const content = [
    h('span', { class: 'latin', lang: 'la' }, entry.la),
    h('span', { class: 'word-meaning' }, entry.de),
    h('span', { class: 'word-kind' }, entry.kind),
    analyses.length ? h('span', { class: 'word-analysis' }, analyses.join(' · ')) : null
  ];
  if (!entry.table) return h('li', {}, h('div', { class: 'word-row' }, content));
  const href = `#/grammatik/tabellen?art=${entry.table.art}&wort=${entry.table.wort}`;
  return h('li', {}, h('a', { class: 'word-row', href }, content));
}

function wordList(data, query) {
  const lexicon = buildLexicon(data);
  const count = h('p', { class: 'word-count', role: 'status' });
  const list = h('ul', { class: 'word-list' });
  const input = h('input', {
    type: 'search',
    id: 'word-search',
    value: query.get('q') ?? '',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    placeholder: 'z. B. amavit, puellae oder Garten',
    oninput: () => show()
  });
  function show() {
    const hits = searchLexicon(lexicon, input.value);
    count.textContent = hits.length
      ? `${hits.length} ${hits.length === 1 ? 'Eintrag' : 'Einträge'}`
      : 'Nichts gefunden. Die Liste enthält nur den Wortschatz von Latina.';
    clear(list, hits.map(wordRow));
  }
  show();
  return h(
    'div',
    {},
    h('p', {}, h('a', { href: '#/grammatik' }, 'Alle Themen')),
    pageHead('Wörterliste', 'Lateinisches Wort, gebeugte Form oder deutsche Bedeutung eingeben.'),
    h('label', { class: 'field word-search' }, h('span', {}, 'Suchen'), input),
    count,
    list
  );
}

export const GENERATOR_KINDS = [
  { value: 'verb', label: 'Verb' },
  { value: 'noun', label: 'Nomen' },
  { value: 'adjective', label: 'Adjektiv' },
  { value: 'pronoun', label: 'Pronomen' }
];

export function wordOptions(data, kind) {
  if (kind === 'verb') return data.verbs.map((v) => ({ value: v.id, label: `${principalParts(v, data.paradigms)} (${v.de.inf})` }));
  if (kind === 'noun') return data.nouns.map((n) => ({ value: n.id, label: `${n.nom} (${n.de})` }));
  if (kind === 'adjective') return data.adjectives.map((a) => ({ value: a.id, label: `${a.id} (${a.de})` }));
  return data.pronouns.map((p) => ({ value: p.id, label: p.title }));
}

export function generatedTables(data, kind, id, tenses) {
  if (kind === 'verb') return [verbTable(data, id, tenses)];
  if (kind === 'noun') return [nounTable(data, id)];
  if (kind === 'adjective') return adjectiveTables(data, id);
  return pronounTables(data, id);
}

function generator(data, query) {
  const state = {
    kind: GENERATOR_KINDS.some((k) => k.value === query.get('art')) ? query.get('art') : 'verb',
    id: query.get('wort'),
    tenses: data.paradigms.tenses.map((t) => t.id)
  };
  const output = h('div', { class: 'printable', 'aria-live': 'polite' });
  const select = h('select', { id: 'generator-word', onchange: () => { state.id = select.value; show(); } });
  const tenseField = h(
    'div',
    { class: 'field' },
    h('span', {}, 'Zeiten'),
    chipGroup({
      label: 'Zeiten',
      multiple: true,
      options: data.paradigms.tenses.map((t) => ({ value: t.id, label: t.name })),
      selected: state.tenses,
      onChange: (values) => {
        state.tenses = data.paradigms.tenses.map((t) => t.id).filter((id) => values.includes(id));
        show();
      }
    })
  );

  function fill() {
    const options = wordOptions(data, state.kind);
    if (!options.some((o) => o.value === state.id)) state.id = options[0].value;
    clear(select, options.map((o) => h('option', { value: o.value }, o.label)));
    select.value = state.id;
    tenseField.hidden = state.kind !== 'verb';
  }
  function show() {
    clear(output, generatedTables(data, state.kind, state.id, state.tenses).map((m) => tableElement(m)));
  }
  fill();
  show();

  return h(
    'div',
    {},
    h('p', { class: 'no-print' }, h('a', { href: '#/grammatik' }, 'Alle Themen')),
    pageHead('Tabellengenerator', 'Wort wählen – die Tabelle entsteht aus den Grammatikdaten.'),
    h(
      'div',
      { class: 'no-print' },
      h(
        'div',
        { class: 'form-row' },
        h('div', { class: 'field' }, h('span', {}, 'Wortart'), chipGroup({
          label: 'Wortart',
          options: GENERATOR_KINDS,
          selected: state.kind,
          onChange: (value) => { state.kind = value; fill(); show(); }
        })),
        h('label', { class: 'field' }, h('span', {}, 'Wort'), select),
        tenseField
      ),
      h('div', { class: 'button-row section' }, printButton())
    ),
    output
  );
}

export function render({ data, store }, { args, query }) {
  const [id] = args;
  if (!id) return index(data);
  if (id === 'tabellen') return generator(data, query);
  if (id === 'woerter') return wordList(data, query);
  const topic = byId(data.topics, id);
  if (!topic) return index(data);
  store.markRead(topic.id);
  return topicPage(data, topic, data.topics.indexOf(topic));
}
