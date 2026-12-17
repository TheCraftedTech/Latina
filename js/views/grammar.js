import { h } from '../ui/dom.js';
import { pageHead } from '../ui/page.js';
import { icon } from '../ui/icons.js';
import { tableElement } from '../ui/table.js';
import { byId } from '../core/data.js';
import { buildTables, staticTable, verbTable, nounTable, adjectiveTables, pronounTables } from '../grammar/tables.js';
import { conjugate, principalParts } from '../grammar/verbs.js';
import * as words from './words.js';
import * as irregular from './irregular.js';
import { shown } from '../core/macrons.js';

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

function irregularLink() {
  return h(
    'a',
    { class: 'irregular-link', href: '#/grammatik/unregelmaessig' },
    h('strong', {}, 'Unregelmäßige Wörter'),
    h('span', {}, shown('esse, posse, īre, ferre, velle, nōlle, ille, hic, vīs … – alle Formen ausgeschrieben'))
  );
}

function printButton() {
  return h('button', { type: 'button', class: 'button', onclick: () => window.print() }, icon('worksheet'), 'Drucken / PDF');
}

const GROUPS = [
  ['Das Verb', ['personen', 'personalendungen', 'konjugationen', 'esse', 'partizipien']],
  ['Nomen und Begleiter', ['deklinationen', 'kasus', 'hic', 'adjektive']],
  ['Der Satz', ['praepositionen', 'wortarten', 'satzglieder', 'relativ', 'aci', 'merksaetze']]
];

/** Kapitel nach Gebieten; Unbekanntes landet in der letzten Gruppe. */
function groups(data) {
  const grouped = new Set(GROUPS.flatMap(([, ids]) => ids));
  return GROUPS.map(([title, ids], i) => [
    title,
    data.topics.filter((t) => ids.includes(t.id) || (i === GROUPS.length - 1 && !grouped.has(t.id)))
  ]);
}

function index(data) {
  return h(
    'div',
    {},
    pageHead('Grammatik', 'Nachschlagen, zeigen, erklären – für den Anfangsunterricht.'),
    irregularLink(),
    h(
      'div',
      { class: 'directory section' },
      groups(data).map(([title, topics]) =>
        h(
          'div',
          {},
          h('h2', {}, title),
          h(
            'ul',
            {},
            topics.map((topic) =>
              h(
                'li',
                {},
                h(
                  'a',
                  { href: `#/grammatik/${topic.id}` },
                  h('b', { class: 'numeral' }, ROMAN[data.topics.indexOf(topic)]),
                  h('div', {}, h('strong', {}, topic.title), h('span', {}, topic.summary))
                )
              )
            )
          )
        )
      )
    ),
    h('p', {}, 'Ein bestimmtes Wort mit allen Formen? ', h('a', { href: '#/woerter' }, 'Unter „Wörter“ nachschlagen'), '.')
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

export const GENERATOR_KINDS = [
  { value: 'verb', label: 'Verb' },
  { value: 'noun', label: 'Nomen' },
  { value: 'adjective', label: 'Adjektiv' },
  { value: 'pronoun', label: 'Pronomen' }
];

export function wordOptions(data, kind) {
  if (kind === 'verb') return [...data.verbs, ...data.deponents].map((v) => ({ value: v.id, label: `${principalParts(v, data.paradigms)} (${v.de.inf})` }));
  if (kind === 'noun') return data.nouns.map((n) => ({ value: n.id, label: `${n.nom} (${n.de})` }));
  if (kind === 'adjective') return data.adjectives.map((a) => ({ value: a.id, label: `${a.id} (${a.de})` }));
  return data.pronouns.map((p) => ({ value: p.id, label: p.title }));
}

/** Je eine Tabelle für jede gewählte Verbindung aus Modus und Aktiv/Passiv, die das Verb hat. */
function verbTables(data, id, tenses, { moods = ['ind'], voices = ['act'] }) {
  const verb = byId(data.verbs, id) ?? byId(data.deponents, id);
  // Deponentien haben nur eine Reihe, mit passiven Formen und aktiver Bedeutung.
  const wanted = verb.conjugation === 'deponens' ? ['act'] : voices;
  const tables = moods.flatMap((mood) =>
    wanted
      .filter((voice) => voice === 'act' || verb.passive)
      .flatMap((voice) => {
        const usable = tenses.filter((t) => conjugate(verb, data.paradigms, t, { mood, voice }));
        return usable.length ? [verbTable(data, id, usable, { mood, voice })] : [];
      })
  );
  return tables.length ? tables : [verbTable(data, id, tenses)];
}

export function generatedTables(data, kind, id, tenses, options = {}) {
  if (kind === 'verb') return verbTables(data, id, tenses, options);
  if (kind === 'noun') return [nounTable(data, id)];
  if (kind === 'adjective') return adjectiveTables(data, id);
  return pronounTables(data, id);
}

export function render(ctx, { args, query }) {
  const { data, store } = ctx;
  const [id] = args;
  if (!id) return index(data);
  // Alte Adressen der Wörterliste und des Tabellengenerators.
  if (id === 'woerter' || id === 'tabellen') return words.render(ctx, { args: [], query });
  if (id === 'wort') return words.render(ctx, { args: [args[1]], query });
  if (id === 'unregelmaessig') return irregular.render(ctx, { query });
  const topic = byId(data.topics, id);
  if (!topic) return index(data);
  store.markRead(topic.id);
  return topicPage(data, topic, data.topics.indexOf(topic));
}
