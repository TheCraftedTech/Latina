// Lokale Statistik: Kennzahlen, Themen, letzte Runden.
import { h, clear } from '../ui/dom.js';
import { pageHead } from '../ui/page.js';
import { topicName, typeName, TOPICS } from '../exercises/catalog.js';

const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

const dateFormat = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
const formatDate = (iso) => dateFormat.format(new Date(iso));

const stat = (value, label) => h('div', { class: 'card stat' }, h('strong', {}, value), h('span', {}, label));

export function render({ data, store }) {
  const root = h('div');

  function draw() {
    const state = store.snapshot();
    const { totals } = state;
    const practiced = TOPICS.filter((t) => state.topics[t.id]?.answered);
    const read = data.topics.filter((t) => state.read.includes(t.id));

    clear(
      root,
      pageHead('Fortschritt', 'Diese Zahlen liegen nur auf diesem Gerät.'),
      h(
        'div',
        { class: 'stats' },
        stat(totals.sessions, 'Übungsrunden abgeschlossen'),
        stat(totals.answered, 'Fragen beantwortet'),
        stat(totals.correct, 'richtig'),
        stat(totals.answered - totals.correct, 'falsch'),
        stat(`${percent(totals.correct, totals.answered)} %`, 'Trefferquote')
      ),

      h(
        'section',
        { class: 'section' },
        h('h2', {}, 'Geübte Themen'),
        practiced.length
          ? practiced.map((topic) => {
              const s = state.topics[topic.id];
              const share = percent(s.correct, s.answered);
              return h(
                'div',
                { class: 'meter-row' },
                h('span', {}, topic.title),
                h('div', { class: 'meter', 'aria-hidden': 'true' }, h('span', { style: `width: ${share}%` })),
                h('span', {}, `${share} % · ${s.correct} von ${s.answered}`)
              );
            })
          : h('p', {}, 'Noch nichts geübt. ', h('a', { href: '#/unterricht' }, 'Die erste Runde starten.'))
      ),

      h(
        'section',
        { class: 'section' },
        h('h2', {}, 'Letzte Runden'),
        state.history.length
          ? h(
              'div',
              { class: 'table-wrap' },
              h(
                'table',
                { class: 'grammar prose' },
                h('thead', {}, h('tr', {}, ['Wann', 'Thema', 'Übungsart', 'Ergebnis'].map((c) => h('th', { scope: 'col' }, c)))),
                h(
                  'tbody',
                  {},
                  state.history.slice(0, 10).map((entry) =>
                    h(
                      'tr',
                      {},
                      h('td', {}, formatDate(entry.date)),
                      h('td', {}, topicName(entry.topic)),
                      h('td', {}, typeName(entry.type)),
                      h('td', {}, `${entry.correct} von ${entry.total}`)
                    )
                  )
                )
              )
            )
          : h('p', {}, 'Abgeschlossene Runden erscheinen hier.')
      ),

      h(
        'section',
        { class: 'section' },
        h('h2', {}, 'Angesehene Grammatikthemen'),
        read.length
          ? h('div', { class: 'chips' }, read.map((t) => h('a', { class: 'chip', href: `#/grammatik/${t.id}` }, t.title)))
          : h('p', {}, 'Noch keines. ', h('a', { href: '#/grammatik' }, 'Zur Grammatik.'))
      ),

      resetSection()
    );
  }

  /** Löschen braucht eine zweite, bewusste Bestätigung. */
  function resetSection() {
    const area = h('section', { class: 'section' });
    const ask = () =>
      clear(area, h('button', { type: 'button', class: 'button', onclick: confirm }, 'Fortschritt löschen'));
    const confirm = () =>
      clear(
        area,
        h(
          'div',
          { class: 'notice' },
          h('p', {}, 'Alle Ergebnisse, der Verlauf und die Karteikästen des Vokabeltrainers auf diesem Gerät werden gelöscht. Lektionen und Einstellungen bleiben. Das lässt sich nicht rückgängig machen.'),
          h(
            'div',
            { class: 'button-row' },
            h('button', { type: 'button', class: 'button primary', onclick: () => { store.reset(); draw(); } }, 'Endgültig löschen'),
            h('button', { type: 'button', class: 'button', onclick: ask }, 'Abbrechen')
          )
        )
      );
    ask();
    return area;
  }

  draw();
  return root;
}
