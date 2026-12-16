import { h, clear, chipGroup } from '../ui/dom.js';
import { pageHead } from '../ui/page.js';
import { icon } from '../ui/icons.js';
import { tableElement } from '../ui/table.js';
import { byId } from '../core/data.js';
import { buildTables, staticTable, verbTable, nounTable, adjectiveTables, pronounTables } from '../grammar/tables.js';
import { principalParts } from '../grammar/verbs.js';
import { buildLexicon, searchLexicon } from '../grammar/lexicon.js';
import { loadDictionary, dictionaryTables, DICTIONARY_TENSES } from '../grammar/dictionary.js';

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

const PAGE_SIZE = 40;

function wordRow({ entry, analyses }) {
  const content = [
    h('span', { class: 'latin', lang: 'la' }, entry.la),
    h('span', { class: 'word-meaning' }, entry.de),
    h('span', { class: 'word-kind' }, entry.kind),
    analyses.length ? h('span', { class: 'word-analysis' }, analyses.join(' · ')) : null
  ];
  const href = entry.table
    ? `#/grammatik/tabellen?art=${entry.table.art}&wort=${entry.table.wort}`
    : entry.word && `#/grammatik/wort/${entry.word}`;
  return h('li', {}, href ? h('a', { class: 'word-row', href }, content) : h('div', { class: 'word-row' }, content));
}

function sourceNote() {
  return h(
    'p',
    { class: 'source-note' },
    'Großer Wortschatz: Dickinson College Commentaries, Latin Core Vocabulary, und Wiktionary (beide CC BY-SA). ',
    h('a', { href: '#/hilfe' }, 'Mehr zu den Quellen')
  );
}

/** Zeigt den Platzhalter sofort und füllt ihn, sobald das Wörterbuch da ist. */
function withDictionary(fill) {
  const node = h('div', {}, h('p', { role: 'status' }, 'Wörterbuch wird geladen …'));
  loadDictionary().then(
    (dictionary) => clear(node, fill(dictionary)),
    (error) => {
      console.error(error);
      clear(node, h('p', { class: 'notice' }, 'Das Wörterbuch konnte nicht geladen werden. Lade die Seite neu.'));
    }
  );
  return node;
}

function wordList(data, query) {
  return h(
    'div',
    {},
    h('p', {}, h('a', { href: '#/grammatik' }, 'Alle Themen')),
    pageHead('Wörterliste', 'Lateinisches Wort, gebeugte Form oder deutsche Bedeutung eingeben.'),
    withDictionary((dictionary) => wordSearch(buildLexicon(data, dictionary), query))
  );
}

function wordSearch(lexicon, query) {
  const count = h('p', { class: 'word-count', role: 'status' });
  const list = h('ul', { class: 'word-list' });
  const more = h('button', { type: 'button', class: 'button', onclick: () => { limit += PAGE_SIZE * 2; show(); } }, 'Mehr anzeigen');
  let limit = PAGE_SIZE;
  const input = h('input', {
    type: 'search',
    id: 'word-search',
    value: query.get('q') ?? '',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    placeholder: 'z. B. amavit, puellae oder Garten',
    oninput: () => { limit = PAGE_SIZE; show(); }
  });
  function show() {
    const hits = searchLexicon(lexicon, input.value);
    count.textContent = hits.length
      ? `${hits.length} ${hits.length === 1 ? 'Eintrag' : 'Einträge'}`
      : 'Nichts gefunden. Prüfe die Schreibweise; Längenzeichen brauchst du nicht.';
    clear(list, hits.slice(0, limit).map(wordRow));
    more.hidden = hits.length <= limit;
  }
  show();
  return [h('label', { class: 'field word-search' }, h('span', {}, 'Suchen'), input), count, list, more, sourceNote()];
}

/** Eigene Seite für ein Wort aus dem großen Wörterbuch. */
function wordPage(data, id) {
  return h(
    'div',
    {},
    h('p', { class: 'no-print' }, h('a', { href: '#/grammatik/woerter' }, 'Wörterliste')),
    withDictionary((dictionary) => {
      const entry = byId(dictionary.entries, id);
      if (!entry) return h('p', { class: 'notice' }, 'Dieses Wort gibt es nicht.');
      let tenses = ['praesens', 'imperfekt', 'perfekt'];
      const output = h('div', { 'aria-live': 'polite' });
      const show = () =>
        clear(output, dictionaryTables(data, entry, tenses).map((model) => tableElement(model)));
      const available = DICTIONARY_TENSES.filter((t) => entry.v?.t[t.id]);
      // Verben ohne Präsens (coepi) starten mit dem, was es gibt.
      if (entry.v && !available.some((t) => tenses.includes(t.id))) tenses = available.map((t) => t.id);
      show();
      const forms = entry.v
        ? [entry.v.inf ? `Infinitiv: ${entry.v.inf}` : null, entry.v.imp ? `Imperativ: ${entry.v.imp.join(', ')}` : null]
        : [];
      return h(
        'article',
        { class: 'printable' },
        pageHead(entry.la, `${entry.de} · ${entry.k}`),
        forms.filter(Boolean).length ? h('p', {}, forms.filter(Boolean).join(' · ')) : null,
        available.length > 1
          ? h(
              'div',
              { class: 'field section no-print' },
              h('span', {}, 'Zeiten'),
              chipGroup({
                label: 'Zeiten',
                multiple: true,
                options: available.map((t) => ({ value: t.id, label: t.name })),
                selected: tenses,
                onChange: (values) => { tenses = values; show(); }
              })
            )
          : null,
        h('div', { class: 'button-row section no-print' }, printButton()),
        output,
        sourceNote()
      );
    })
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
  if (id === 'wort') return wordPage(data, args[1]);
  const topic = byId(data.topics, id);
  if (!topic) return index(data);
  store.markRead(topic.id);
  return topicPage(data, topic, data.topics.indexOf(topic));
}
