// „Wörter“: nachschlagen, eigene Stammformen beugen, Vokabeln üben.
import { h, clear, chipGroup } from '../ui/dom.js';
import { pageHead } from '../ui/page.js';
import { icon } from '../ui/icons.js';
import { tableElement } from '../ui/table.js';
import { loadDictionary } from '../grammar/dictionary.js';
import { buildLexicon, searchLexicon, plainText } from '../grammar/lexicon.js';
import { loadBigLexicon, findForm, findStart, findGerman } from '../grammar/big-lexicon.js';
import { guessFromForm, parseStemForms } from '../grammar/guess.js';
import { lexemeForms } from '../grammar/morph/index.js';
import { formSections, classification } from '../grammar/morph/tables.js';
import { pronounTables } from '../grammar/tables.js';
import { MACRONS, bare } from '../core/macrons.js';
import * as trainer from './trainer.js';
import * as lesson from './lesson.js';

const PAGE_SIZE = 40;

const TABS = [
  ['', 'Wort beugen'],
  ['formen', 'Stammformen selbst eingeben'],
  ['trainer', 'Vokabeltrainer'],
  ['lektion', 'Lektionen']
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
    'Wörter und Stammformen: Dickinson College Commentaries, eigene Ergänzungen und das Wiktionary (CC BY-SA). ',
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

const HITS = 6;

function wordRow({ entry }) {
  const content = [
    h('span', { class: 'latin', lang: 'la' }, entry.la),
    h('span', { class: 'word-meaning' }, entry.de),
    h('span', { class: 'word-kind' }, entry.kind)
  ];
  return h(
    'li',
    {},
    entry.word ? h('a', { class: 'word-row', href: `#/woerter/${entry.word}` }, content) : h('div', { class: 'word-row' }, content)
  );
}

/** Ohne Eingabe: die Wortliste zum Blättern. */
function browse(words) {
  let limit = PAGE_SIZE;
  const list = h('ul', { class: 'word-list' });
  const all = searchLexicon(words, '');
  const more = h('button', { type: 'button', class: 'button', onclick: () => { limit += PAGE_SIZE * 2; show(); } }, 'Mehr anzeigen');
  function show() {
    clear(list, all.slice(0, limit).map(wordRow));
    more.hidden = all.length <= limit;
  }
  show();
  return [h('h2', {}, 'Grundwortschatz'), h('p', { class: 'word-count' }, `${all.length} Einträge zum Blättern. Beim Tippen werden über 40 000 Wörter durchsucht.`), list, more];
}

const meaningShort = (text) => text.split(/[;,(]/)[0].trim();
const entryKey = (entry) => `${entry.kind}|${bare((entry.lexeme?.pp?.slice(0, 2) ?? []).join(',').toLowerCase())}`;

/** Treffer aus dem Grundwortschatz und dem großen Verzeichnis, genaue Formen zuerst. */
function lookup(words, big, query) {
  const own = searchLexicon(words, query);
  const seen = new Set(own.map((hit) => entryKey(hit.entry)));
  const unseen = (hit) => {
    const key = entryKey(hit.entry);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  };
  const exact = [...own.filter((hit) => hit.exact), ...findForm(big, query).filter(unseen)];
  const rest = own.filter((hit) => !hit.exact);
  rest.push(...findStart(big, query).map((entry) => ({ entry, analyses: [] })).filter(unseen));
  rest.push(...findGerman(big, query).map((entry) => ({ entry, analyses: [] })).filter(unseen));
  return { exact, rest };
}

/** Überschrift, Einordnung und Tabellen zu einem Treffer. */
function detail(data, hit, query) {
  const { entry, analyses } = hit;
  const heading = h('h2', { class: 'word-title latin', lang: 'la' }, entry.la);
  const found = analyses.length
    ? h('p', { class: 'word-analysis' }, h('span', { class: 'latin', lang: 'la' }, query), ` ist: ${analyses.join(' · ')}`)
    : null;
  if (entry.pronoun) {
    return [
      heading,
      h('p', { class: 'word-facts' }, `${entry.de} · Pronomen`),
      found,
      h('div', { class: 'form-controls no-print' }, printButton()),
      h('div', { class: 'form-tables' }, pronounTables(data, entry.pronoun.id).map((m) => tableElement(m)))
    ];
  }
  if (!entry.lexeme) return [heading, h('p', { class: 'word-facts' }, `${entry.de} · ${entry.kind}, wird nicht gebeugt`), found];
  const result = lexemeForms(entry.lexeme);
  return [
    heading,
    h('p', { class: 'word-facts' }, [entry.de, classification(result)].filter(Boolean).join(' · ')),
    found,
    formBrowser(result, query)
  ];
}

/** Stammformen oder Vermutung: Tabellen zu einem Wort, das nicht aus dem Verzeichnis kommt. */
function ownTables(lexeme) {
  const result = lexemeForms(lexeme);
  return [
    h('h2', { class: 'word-title latin', lang: 'la' }, lexeme.pp.filter(Boolean).join(', ')),
    h('p', { class: 'word-facts' }, classification(result)),
    formBrowser(result)
  ];
}

function guessBlock(query) {
  const guesses = guessFromForm(query);
  if (!guesses.length) {
    return [h('p', { class: 'hint' }, 'Tipp: Gib die Grundform ein (z. B. „laudare“ oder „rex“) oder mehrere Stammformen mit Komma („rex, regis m“).')];
  }
  const output = h('div', { class: 'printable' });
  const show = (index) => clear(output, ownTables(guesses[index].lexeme));
  show(0);
  return [
    h(
      'p',
      { class: 'guess-note' },
      h('strong', {}, 'Vermutung nach den Regeln: '),
      `„${query}“ steht in keinem Verzeichnis. Prüfe, welches Muster passt, oder `,
      h('a', { href: '#/woerter/formen' }, 'gib die Stammformen selbst ein'),
      '.'
    ),
    chipGroup({
      label: 'Muster',
      className: 'chips no-print',
      options: guesses.map((g, i) => ({ value: String(i), label: g.label })),
      selected: '0',
      onChange: (value) => show(Number(value))
    }),
    output
  ];
}

/** Trefferauswahl als Knöpfe; darunter die Tabellen zum gewählten Wort. */
function results(data, words, big, text) {
  if (text.includes(',')) {
    const lexeme = parseStemForms(plainText(text));
    if (lexeme) {
      try {
        return h('div', { class: 'printable' }, ownTables(lexeme));
      } catch (error) {
        return h('p', { class: 'hint', role: 'status' }, error.message);
      }
    }
  }
  const query = plainText(text);
  const { exact, rest } = lookup(words, big, query);
  const hits = [...exact, ...rest];
  if (!hits.length) return h('div', {}, guessBlock(query));

  const output = h('div', { class: 'printable' });
  const list = h('div', { class: 'hit-list', role: 'group', 'aria-label': 'Treffer' });
  let selected = exact.length ? exact[0] : hits.find((hit) => meaningShort(hit.entry.de).toLowerCase().split(' ').includes(query)) ?? null;
  let showAll = false;

  function choose(hit) {
    selected = hit;
    draw();
    clear(output, detail(data, hit, query));
  }
  function draw() {
    const visible = showAll ? hits.slice(0, 60) : hits.slice(0, HITS);
    clear(
      list,
      visible.map((hit) =>
        h(
          'button',
          { type: 'button', class: 'hit', 'aria-pressed': String(hit === selected), onclick: () => choose(hit) },
          h('span', { class: 'latin', lang: 'la' }, hit.entry.la),
          h('span', {}, [meaningShort(hit.entry.de), hit.entry.kind].filter(Boolean).join(' · '))
        )
      ),
      !showAll && hits.length > HITS
        ? h('button', { type: 'button', class: 'link-button', onclick: () => { showAll = true; draw(); } }, `${Math.min(hits.length, 60) - HITS} weitere`)
        : null
    );
  }

  draw();
  if (selected) clear(output, detail(data, selected, query));
  else clear(output, h('p', { class: 'hint' }, 'Wähle ein Wort, um seine Formen zu sehen.'));
  return h(
    'div',
    {},
    exact.length ? null : h('p', { class: 'hint', role: 'status' }, `Keine Form „${text.trim()}“ gefunden. Meinst du eines dieser Wörter?`),
    // Bei genau einem Treffer wäre die Auswahl nur eine Wiederholung der Überschrift.
    hits.length > 1 || !exact.length ? h('div', { class: 'no-print' }, list) : null,
    output,
    // Kein genauer Treffer: die Vermutung trotzdem anbieten.
    !exact.length && guessFromForm(query).length
      ? h('details', { class: 'advanced no-print' }, h('summary', {}, `„${query}“ trotzdem nach den Regeln beugen`), guessBlock(query))
      : null,
    sourceNote()
  );
}

function search(data, words, query) {
  const area = h('div', { class: 'search-area' });
  let timer = null;
  let request = 0;
  const input = h('input', {
    type: 'search',
    id: 'word-search',
    value: query.get('q') ?? '',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    placeholder: 'z. B. laudare, rex, tulerunt, civium oder Garten',
    oninput: () => {
      clearTimeout(timer);
      timer = setTimeout(show, 180);
    }
  });

  async function show() {
    const text = input.value;
    const ticket = (request += 1);
    // Die Adresse folgt der Eingabe, damit man genau diese Seite teilen kann.
    history.replaceState(null, '', text.trim() ? `#/woerter?q=${encodeURIComponent(text.trim())}` : '#/woerter');
    if (!text.trim()) {
      clear(area, browse(words));
      return;
    }
    clear(area, h('p', { class: 'hint', role: 'status' }, 'Suche …'));
    try {
      const big = await loadBigLexicon();
      if (ticket === request) clear(area, results(data, words, big, text));
    } catch (error) {
      console.error(error);
      if (ticket === request) clear(area, h('p', { class: 'notice' }, 'Das Wörterverzeichnis konnte nicht geladen werden. Lade die Seite neu.'));
    }
  }

  if (input.value.trim()) show();
  else clear(area, browse(words));
  return [h('label', { class: 'field word-search no-print' }, h('span', {}, 'Lateinisches Wort in irgendeiner Form, oder deutsche Bedeutung'), input), area];
}

// ---------- Formentabellen ----------

const DEFAULT_SECTIONS = { verb: ['indikativ'], noun: ['deklination'], adjective: ['positiv'] };
const VOICES = [{ value: 'act', label: 'Aktiv' }, { value: 'pass', label: 'Passiv' }];

// Gesucht wird ohne Längenzeichen, darum auch die Zellen ohne vergleichen.
const plainCell = (text) => bare(text.toLowerCase());
const cellsOf = (tables) => tables.flatMap((t) => t.rows.flatMap((row) => row.cells.map((cell) => plainCell(cell.text))));

/**
 * Auswahl der Abschnitte (Indikativ, Konjunktiv …) und darunter die Tabellen.
 * highlight: diese Form wird markiert und ihr Abschnitt mit geöffnet.
 */
export function formBrowser(result, highlight = '') {
  const sections = formSections(result);
  const hasVoices = result.type === 'verb' && sections.some((s) => s.tables.some((t) => t.voice === 'pass'));
  let selected = DEFAULT_SECTIONS[result.type].filter((id) => sections.some((s) => s.id === id));
  if (!selected.length) selected = [sections[0].id];
  let voices = ['act'];
  if (highlight) {
    const matching = sections.filter((s) => cellsOf(s.tables).includes(highlight));
    // Nur dann zusätzlich öffnen, wenn die Form in den sichtbaren Tabellen nicht vorkommt.
    const visible = (s) => cellsOf(s.tables.filter((t) => !t.voice || !hasVoices || voices.includes(t.voice))).includes(highlight);
    if (matching.length && !matching.some((s) => selected.includes(s.id) && visible(s))) {
      const first = matching[0];
      if (!selected.includes(first.id)) selected = [...selected, first.id];
      if (!visible(first)) voices = ['act', 'pass'];
    }
  }
  const output = h('div', { class: 'forms', 'aria-live': 'polite' });

  const mark = () => {
    for (const cell of output.querySelectorAll('td')) cell.classList.toggle('found', plainCell(cell.textContent) === highlight);
  };
  const show = () => {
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
    if (highlight) mark();
  };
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
  const pp = (MACRONS && entry.lexeme.mpp) || entry.lexeme.pp;
  if (result.type === 'verb') return pp.filter(Boolean).join(', ');
  if (result.type === 'noun') return `${pp.join(', ')}${entry.lexeme.gender ? ` ${entry.lexeme.gender.charAt(0)}.` : ''}`;
  return pp.join(', ');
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
  // Selbst gesetzte Längenzeichen bleiben erhalten, wenn sie angezeigt werden sollen.
  const typed = (id) => (MACRONS ? (values[id] ?? '').normalize('NFC').trim().toLowerCase() : clean(id));
  if (type === 'verb') return { type, pp: ['p1', 'inf', 'perf', 'sup'].map(typed) };
  if (type === 'noun') return { type, pp: [typed('nom'), typed('gen')], gender };
  const pp = ['m', 'f', 'n'].map(typed).filter(Boolean);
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
  if (id === 'lektion') return lesson.render(ctx, { query, tabs: tabs('lektion') });
  if (id === 'formen') return page('formen', 'Wörter', 'Stammformen eingeben, alle Formen bekommen.', ownWord());
  if (id) return wordPage(ctx.data, id);
  return page(
    '',
    'Wörter',
    'Tippe ein lateinisches Wort – alle Formen erscheinen sofort.',
    withLexicon(ctx.data, (words) => search(ctx.data, words, query))
  );
}
