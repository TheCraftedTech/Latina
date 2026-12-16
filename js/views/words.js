// „Wörter“: nachschlagen, eigene Stammformen beugen, Vokabeln üben.
import { h, clear, chipGroup } from '../ui/dom.js';
import { pageHead } from '../ui/page.js';
import { icon } from '../ui/icons.js';
import { tableElement } from '../ui/table.js';
import { loadDictionary } from '../grammar/dictionary.js';
import { buildLexicon, searchLexicon, plainText } from '../grammar/lexicon.js';
import { lexemeForms } from '../grammar/morph/index.js';
import { formSections, classification } from '../grammar/morph/tables.js';
import { pronounTables } from '../grammar/tables.js';
import * as trainer from './trainer.js';

const PAGE_SIZE = 40;

const TABS = [
  ['', 'Nachschlagen'],
  ['formen', 'Eigenes Wort beugen'],
  ['trainer', 'Vokabeltrainer']
];

function tabs(active) {
  return h(
    'nav',
    { class: 'tabs no-print', 'aria-label': 'Bereiche unter Wörter' },
    TABS.map(([path, label]) =>
      h('a', { href: path ? `#/woerter/${path}` : '#/woerter', 'aria-current': path === active ? 'page' : null }, label)
    )
  );
}

const printButton = () =>
  h('button', { type: 'button', class: 'button', onclick: () => window.print() }, icon('worksheet'), 'Drucken / PDF');

function sourceNote() {
  return h(
    'p',
    { class: 'source-note' },
    'Wortschatz: Dickinson College Commentaries und eigene Ergänzungen, Stammformen aus dem Wiktionary (CC BY-SA). ',
    h('a', { href: '#/hilfe' }, 'Mehr zu den Quellen')
  );
}

let lexicon = null;

/** Zeigt den Platzhalter sofort und füllt ihn, sobald das Wörterbuch da ist. */
export function withLexicon(data, fill) {
  if (lexicon) return h('div', {}, fill(lexicon));
  const node = h('div', {}, h('p', { role: 'status' }, 'Wörterbuch wird geladen …'));
  loadDictionary().then(
    (dictionary) => {
      lexicon = buildLexicon(data, dictionary);
      clear(node, fill(lexicon));
    },
    (error) => {
      console.error(error);
      clear(node, h('p', { class: 'notice' }, 'Das Wörterbuch konnte nicht geladen werden. Lade die Seite neu.'));
    }
  );
  return node;
}

// ---------- Nachschlagen ----------

function wordRow({ entry, analyses }) {
  const content = [
    h('span', { class: 'latin', lang: 'la' }, entry.la),
    h('span', { class: 'word-meaning' }, entry.de),
    h('span', { class: 'word-kind' }, entry.kind),
    analyses.length ? h('span', { class: 'word-analysis' }, analyses.join(' · ')) : null
  ];
  return h(
    'li',
    {},
    entry.word ? h('a', { class: 'word-row', href: `#/woerter/${entry.word}` }, content) : h('div', { class: 'word-row' }, content)
  );
}

function search(words, query) {
  const count = h('p', { class: 'word-count', role: 'status' });
  const list = h('ul', { class: 'word-list' });
  let limit = PAGE_SIZE;
  const more = h('button', { type: 'button', class: 'button', onclick: () => { limit += PAGE_SIZE * 2; show(); } }, 'Mehr anzeigen');
  const input = h('input', {
    type: 'search',
    id: 'word-search',
    value: query.get('q') ?? '',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    placeholder: 'z. B. amavit, civium oder Garten',
    oninput: () => { limit = PAGE_SIZE; show(); }
  });
  function show() {
    const hits = searchLexicon(words, input.value);
    count.textContent = hits.length
      ? `${hits.length} ${hits.length === 1 ? 'Eintrag' : 'Einträge'}`
      : 'Nichts gefunden. Prüfe die Schreibweise; Längenzeichen brauchst du nicht.';
    clear(list, hits.slice(0, limit).map(wordRow));
    more.hidden = hits.length <= limit;
  }
  show();
  return [h('label', { class: 'field word-search' }, h('span', {}, 'Lateinisches Wort, gebeugte Form oder deutsche Bedeutung'), input), count, list, more, sourceNote()];
}

// ---------- Formentabellen ----------

const DEFAULT_SECTIONS = { verb: ['indikativ'], noun: ['deklination'], adjective: ['positiv'] };
const VOICES = [{ value: 'act', label: 'Aktiv' }, { value: 'pass', label: 'Passiv' }];

/** Auswahl der Abschnitte (Indikativ, Konjunktiv …) und darunter die Tabellen. */
export function formBrowser(result) {
  const sections = formSections(result);
  const hasVoices = result.type === 'verb' && sections.some((s) => s.tables.some((t) => t.voice === 'pass'));
  let selected = DEFAULT_SECTIONS[result.type].filter((id) => sections.some((s) => s.id === id));
  if (!selected.length) selected = [sections[0].id];
  let voices = ['act'];
  const output = h('div', { class: 'forms', 'aria-live': 'polite' });

  const show = () =>
    clear(
      output,
      sections
        .filter((s) => selected.includes(s.id))
        .map((section) =>
          h(
            'section',
            { class: 'form-section' },
            h('h2', {}, section.title),
            h(
              'div',
              { class: 'form-tables' },
              section.tables.filter((t) => !t.voice || !hasVoices || voices.includes(t.voice)).map((model) => tableElement(model))
            )
          )
        )
    );
  show();

  return h(
    'div',
    {},
    h(
      'div',
      { class: 'form-controls no-print' },
      sections.length > 1
        ? chipGroup({
            label: 'Abschnitte',
            multiple: true,
            options: sections.map((s) => ({ value: s.id, label: s.title })),
            selected,
            onChange: (values) => { selected = values; show(); }
          })
        : null,
      hasVoices
        ? chipGroup({ label: 'Aktiv oder Passiv', multiple: true, options: VOICES, selected: voices, onChange: (values) => { voices = values; show(); } })
        : null,
      printButton()
    ),
    output
  );
}

function principalLine(result, entry) {
  if (result.type === 'verb') {
    const [p1, inf, perf, sup] = entry.lexeme.pp;
    return [p1, inf, perf, sup].filter(Boolean).join(', ');
  }
  if (result.type === 'noun') return `${entry.lexeme.pp.join(', ')}${entry.lexeme.gender ? ` ${entry.lexeme.gender.charAt(0)}.` : ''}`;
  return entry.lexeme.pp.join(', ');
}

function wordPage(data, id) {
  return h(
    'div',
    {},
    h('p', { class: 'no-print' }, h('a', { href: '#/woerter' }, 'Zurück zum Nachschlagen')),
    withLexicon(data, (words) => {
      const entry = words.find((e) => e.word === id);
      if (!entry) return h('p', { class: 'notice' }, 'Dieses Wort gibt es nicht.');
      if (entry.pronoun) {
        return h(
          'article',
          { class: 'printable' },
          pageHead(entry.la, `${entry.de} · Pronomen`),
          h('div', { class: 'form-controls no-print' }, printButton()),
          h('div', { class: 'form-tables' }, pronounTables(data, entry.pronoun.id).map((m) => tableElement(m)))
        );
      }
      const result = lexemeForms(entry.lexeme);
      return h(
        'article',
        { class: 'printable' },
        pageHead(entry.la, entry.de),
        h('p', { class: 'word-facts' }, h('span', { class: 'latin', lang: 'la' }, principalLine(result, entry)), ` – ${classification(result)}`),
        formBrowser(result),
        sourceNote()
      );
    })
  );
}

// ---------- Eigenes Wort ----------

const INPUTS = {
  verb: [
    { id: 'p1', label: '1. Person Präsens', placeholder: 'laudo', required: true },
    { id: 'inf', label: 'Infinitiv', placeholder: 'laudare', required: true },
    { id: 'perf', label: 'Perfekt', placeholder: 'laudavi' },
    { id: 'sup', label: 'Supinum', placeholder: 'laudatum' }
  ],
  noun: [
    { id: 'nom', label: 'Nominativ Singular', placeholder: 'rex', required: true },
    { id: 'gen', label: 'Genitiv Singular', placeholder: 'regis', required: true }
  ],
  adjective: [
    { id: 'm', label: 'maskulin', placeholder: 'acer', required: true },
    { id: 'f', label: 'feminin', placeholder: 'acris' },
    { id: 'n', label: 'neutrum (oder Genitiv)', placeholder: 'acre' }
  ]
};
const EXAMPLES = {
  verb: ['porto, portare, portavi, portatum', 'mitto, mittere, misi, missum', 'loquor, loqui, locutus sum', 'transeo, transire, transii, transitum'],
  noun: ['tempestas, tempestatis, f', 'animal, animalis, n', 'exercitus, exercitus, m', 'fides, fidei, f'],
  adjective: ['miser, misera, miserum', 'celer, celeris, celere', 'audax, audacis', 'brevis, breve']
};

const GENDERS = [{ value: 'm', label: 'maskulin' }, { value: 'f', label: 'feminin' }, { value: 'n', label: 'neutrum' }];

/** Eingaben in einen Eintrag für die Formen-Maschine umwandeln; wirft verständliche Fehler. */
export function ownLexeme(type, values, gender) {
  const clean = (id) => plainText(values[id] ?? '');
  const missing = INPUTS[type].find((field) => field.required && !clean(field.id));
  if (missing) throw new Error(`Es fehlt: ${missing.label}.`);
  if (INPUTS[type].some((field) => !/^[a-z]*( sum)?$/.test(clean(field.id)))) {
    throw new Error('Bitte nur lateinische Buchstaben eingeben (beim Deponens: „locutus sum“).');
  }
  if (type === 'verb') return { type, pp: ['p1', 'inf', 'perf', 'sup'].map(clean) };
  if (type === 'noun') return { type, pp: [clean('nom'), clean('gen')], gender };
  const pp = ['m', 'f', 'n'].map(clean).filter(Boolean);
  if (pp.length < 2) throw new Error('Gib mindestens zwei Formen an, z. B. „brevis, breve“ oder „audax, audacis“.');
  return { type, pp };
}

function ownWord() {
  const state = { type: 'verb', values: {}, gender: 'm' };
  const fields = h('div', { class: 'form-row' });
  const examples = h('p', { class: 'examples-row' });
  const output = h('div', { class: 'printable' });

  function show() {
    const empty = INPUTS[state.type].every((f) => !state.values[f.id]?.trim());
    if (empty) {
      clear(output, h('p', { class: 'hint' }, 'Tippe die Stammformen ein oder wähle ein Beispiel. Die Tabellen entstehen sofort – auch für Wörter aus eurem Lehrbuch.'));
      return;
    }
    try {
      const lexeme = ownLexeme(state.type, state.values, state.gender);
      const result = lexemeForms(lexeme);
      clear(
        output,
        h('h2', { class: 'word-title latin', lang: 'la' }, lexeme.pp.filter(Boolean).join(', ')),
        h('p', { class: 'word-facts' }, classification(result)),
        formBrowser(result)
      );
    } catch (error) {
      clear(output, h('p', { class: 'hint', role: 'status' }, error.message));
    }
  }

  function build() {
    clear(
      fields,
      INPUTS[state.type].map((field) =>
        h(
          'label',
          { class: 'field' },
          h('span', {}, field.label),
          h('input', {
            type: 'text',
            id: `own-${field.id}`,
            value: state.values[field.id] ?? '',
            placeholder: field.placeholder,
            autocomplete: 'off',
            autocapitalize: 'off',
            spellcheck: 'false',
            oninput: (event) => { state.values[field.id] = event.target.value; show(); }
          })
        )
      ),
      state.type === 'noun'
        ? h(
            'div',
            { class: 'field' },
            h('span', {}, 'Genus'),
            chipGroup({ label: 'Genus', options: GENDERS, selected: state.gender, onChange: (value) => { state.gender = value; show(); } })
          )
        : null
    );
    clear(
      examples,
      'Beispiele: ',
      EXAMPLES[state.type].map((text) =>
        h('button', { type: 'button', class: 'link-button latin', onclick: () => useExample(text) }, text)
      )
    );
  }

  function useExample(text) {
    const parts = text.split(', ');
    if (state.type === 'noun') state.gender = parts.pop();
    state.values = Object.fromEntries(INPUTS[state.type].map((field, i) => [field.id, parts[i] ?? '']));
    build();
    show();
  }

  build();
  show();
  return [
    h(
      'div',
      { class: 'no-print' },
      h(
        'div',
        { class: 'field section' },
        h('span', {}, 'Wortart'),
        chipGroup({
          label: 'Wortart',
          options: [{ value: 'verb', label: 'Verb' }, { value: 'noun', label: 'Nomen' }, { value: 'adjective', label: 'Adjektiv' }],
          selected: state.type,
          onChange: (value) => { state.type = value; state.values = {}; build(); show(); }
        })
      ),
      fields,
      examples
    ),
    output
  ];
}

export function render(ctx, { args, query }) {
  const [id] = args;
  const page = (active, title, lead, ...content) => h('div', {}, pageHead(title, lead), tabs(active), content);
  if (id === 'trainer') return trainer.render(ctx, { tabs: tabs('trainer') });
  if (id === 'formen') return page('formen', 'Wörter', 'Stammformen eingeben, alle Formen bekommen.', ownWord());
  if (id) return wordPage(ctx.data, id);
  return page(
    '',
    'Wörter',
    'Jedes Wort mit allen Formen.',
    withLexicon(ctx.data, (words) => search(words, query))
  );
}
