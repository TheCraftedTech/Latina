// Lektionspakete: Wörterliste zusammenstellen, als Link weitergeben, damit üben.
import { h, clear } from '../ui/dom.js';
import { pageHead } from '../ui/page.js';
import { icon } from '../ui/icons.js';
import { cardsView } from '../print/cards.js';
import { testView } from '../print/vocab-test.js';
import { lessonCoverage } from '../core/data.js';
import { parseList, listText, lessonHref, lessonFromQuery, resolveList, lessonCards } from '../core/lesson.js';

const EXAMPLE = 'porta\namare\nrex\nvia = der Weg';

const sameName = (a, b) => a.name === b.name;

/** Liste der Wörter mit Bedeutung; fehlende Angaben werden benannt. */
function wordTable(words) {
  return h(
    'div',
    { class: 'table-wrap' },
    h(
      'table',
      { class: 'grammar lesson-table' },
      h('thead', {}, h('tr', {}, ['Latein', 'Deutsch', 'Wortart'].map((t) => h('th', { scope: 'col' }, t)))),
      h(
        'tbody',
        {},
        words.map((word) =>
          h(
            'tr',
            {},
            h(
              'th',
              { scope: 'row', class: 'latin', lang: 'la' },
              word.entry ? h('a', { href: word.entry.word ? `#/woerter/${word.entry.word}` : `#/woerter?q=${encodeURIComponent(word.word)}` }, word.la) : word.la
            ),
            h('td', {}, word.de || h('span', { class: 'missing' }, word.entry ? 'ohne Bedeutung – mit „= …“ ergänzen' : 'nicht gefunden – mit „= …“ ergänzen')),
            h('td', {}, word.kind)
          )
        )
      )
    )
  );
}

/** Zeigt den Platzhalter und füllt ihn, sobald die Wörter nachgeschlagen sind. */
function resolved(data, items, fill) {
  const node = h('div', {}, h('p', { role: 'status' }, 'Wörter werden nachgeschlagen …'));
  resolveList(data, items).then(
    (words) => clear(node, fill(words)),
    (error) => {
      console.error(error);
      clear(node, h('p', { class: 'notice' }, 'Das Wörterbuch konnte nicht geladen werden. Lade die Seite neu.'));
    }
  );
  return node;
}

// ---------- Zusammenstellen ----------

function builder({ data, store, navigate }, start = null) {
  const preview = h('div', { 'aria-live': 'polite' });
  const name = h('input', { id: 'lesson-name', type: 'text', maxlength: '80', autocomplete: 'off', placeholder: 'z. B. Lektion 3' });
  const list = h('textarea', { id: 'lesson-words', rows: '8', spellcheck: 'false', placeholder: EXAMPLE });
  const open = h('button', { type: 'submit', class: 'button primary big', id: 'lesson-open', disabled: true }, 'Lektion öffnen');
  name.value = start?.name ?? '';
  list.value = start ? listText(start.items) : '';

  let request = 0;
  let typing = null;
  function show() {
    const current = (request += 1);
    const items = parseList(list.value);
    open.disabled = !items.length;
    if (!items.length) return clear(preview);
    return resolveList(data, items).then((words) => {
      if (current === request) clear(preview, h('p', { class: 'word-count' }, `${words.length} Wörter`), wordTable(words));
    });
  }
  list.addEventListener('input', () => {
    clearTimeout(typing);
    typing = setTimeout(show, 250);
  });
  show();

  return h(
    'form',
    {
      class: 'lesson-builder',
      onsubmit: (event) => {
        event.preventDefault();
        const items = parseList(list.value);
        if (!items.length) return;
        const href = lessonHref({ name: name.value.trim() || 'Lektion', items });
        if (location.hash === href) window.dispatchEvent(new HashChangeEvent('hashchange'));
        else navigate(href);
      }
    },
    h('label', { class: 'field' }, h('span', {}, 'Name der Lektion'), name),
    h('label', { class: 'field' }, h('span', {}, 'Vokabeln, je Zeile ein Wort'), list),
    h('p', { class: 'hint' }, 'Grundform genügt (porta, amare, rex). Mit „porta = die Tür“ gilt eure Bedeutung aus dem Buch.'),
    h('div', { class: 'button-row' }, open),
    preview
  );
}

function savedList(ctx) {
  const section = h('section', { class: 'section lesson-saved' });
  function show() {
    const lessons = ctx.store.lessons;
    clear(
      section,
      lessons.length
        ? [
            h('h2', {}, 'Auf diesem Gerät gespeichert'),
            h(
              'ul',
              { class: 'lesson-list' },
              lessons.map((lesson) =>
                h(
                  'li',
                  {},
                  h('a', { href: lessonHref(lesson) }, h('strong', {}, lesson.name), h('span', {}, `${lesson.items.length} Wörter`)),
                  h(
                    'button',
                    {
                      type: 'button',
                      class: 'button quiet',
                      'aria-label': `${lesson.name} löschen`,
                      onclick: () => {
                        ctx.store.removeLesson(lesson.name);
                        show();
                      }
                    },
                    'Löschen'
                  )
                )
              )
            )
          ]
        : null
    );
  }
  show();
  return section;
}

// ---------- eine Lektion ----------

function lessonPage(ctx, lesson) {
  const { data, store, navigate } = ctx;
  const body = h('div');
  const status = h('div', { role: 'status' });

  // Kärtchen oder Test ersetzen die Liste, damit nur sie gedruckt werden.
  function showPrint(words, printView) {
    const { cards, unknown, untranslated } = lessonCards(words);
    const missing = [...unknown, ...untranslated];
    clear(
      body,
      h('h2', {}, lesson.name),
      missing.length ? h('p', { class: 'hint no-print' }, `Ohne Bedeutung und deshalb nicht dabei: ${missing.join(', ')}`) : null,
      printView(cards, { title: lesson.name, onBack: () => clear(body, h('h2', {}, lesson.name), resolved(data, lesson.items, view)) })
    );
  }

  function view(words) {
    const practise = () => {
      const trainer = store.settings.trainer ?? {};
      store.updateSettings({ trainer: { ...trainer, set: 'own', list: listText(lesson.items) } });
      navigate('#/woerter/trainer');
    };
    const use = () => {
      const heads = words.map((w) => w.head);
      const { cards } = lessonCards(words);
      store.updateSettings({ lesson: { name: lesson.name, words: heads, cards: cards.map(({ la, de }) => ({ la, de })) } });
      clear(
        status,
        h(
          'p',
          { class: 'notice' },
          `Eingestellt. Das Thema „Vokabeln“ fragt ${cards.length} Wörter ab; in den Formenübungen kommen ${lessonCoverage(data, heads)} von ${heads.length} vor. `,
          h('a', { href: '#/uebungen' }, 'Zu den Übungen'),
          ' · ',
          h('a', { href: '#/unterricht' }, 'Unterricht'),
          ' · ',
          h('a', { href: '#/spiele' }, 'Lernspiele'),
          ' · ',
          h('a', { href: '#/arbeitsblaetter' }, 'Arbeitsblätter')
        )
      );
    };
    const save = () => {
      store.saveLesson(lesson);
      clear(status, h('p', { class: 'notice' }, `„${lesson.name}“ ist auf diesem Gerät gespeichert.`));
    };
    return [
      h('p', { class: 'word-count' }, `${words.length} Wörter`),
      h(
        'div',
        { class: 'button-row no-print' },
        h('button', { type: 'button', class: 'button primary', id: 'lesson-cards', onclick: practise }, 'Vokabeln üben'),
        h('button', { type: 'button', class: 'button', id: 'lesson-use', onclick: use }, 'In Übungen verwenden'),
        store.lessons.some((l) => sameName(l, lesson) && listText(l.items) === listText(lesson.items))
          ? null
          : h('button', { type: 'button', class: 'button', id: 'lesson-save', onclick: save }, 'Speichern'),
        h('button', { type: 'button', class: 'button', onclick: () => window.print() }, icon('worksheet'), 'Liste drucken'),
        lessonCards(words).cards.length
          ? [
              h('button', { type: 'button', class: 'button', id: 'lesson-print-cards', onclick: () => showPrint(words, cardsView) }, 'Kärtchen'),
              h('button', { type: 'button', class: 'button', id: 'lesson-print-test', onclick: () => showPrint(words, testView) }, 'Vokabeltest')
            ]
          : null,
        h('button', { type: 'button', class: 'button quiet', id: 'lesson-edit', onclick: () => clear(body, builder(ctx, lesson)) }, 'Bearbeiten')
      ),
      status,
      wordTable(words),
      h('p', { class: 'hint no-print' }, 'Zum Weitergeben den Link kopieren (Symbol neben der Überschrift). Die Wörter stehen im Link selbst – niemand braucht ein Konto.')
    ];
  }

  clear(body, h('h2', {}, lesson.name), resolved(data, lesson.items, view));
  return body;
}

export function render(ctx, { query, tabs }) {
  const lesson = lessonFromQuery(query);
  return h(
    'div',
    {},
    pageHead('Wörter', lesson ? 'Eine Lektion: üben, drucken, weitergeben.' : 'Eigene Lektion zusammenstellen und als Link weitergeben.'),
    tabs,
    lesson
      ? [lessonPage(ctx, lesson), h('p', { class: 'no-print' }, h('a', { href: '#/woerter/lektion' }, 'Neue Lektion'))]
      : [builder(ctx), savedList(ctx)]
  );
}
