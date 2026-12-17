// Vokabelkärtchen zum Ausschneiden: beidseitig bedruckt oder in der Mitte gefaltet.
import { h, clear, chipGroup } from '../ui/dom.js';
import { icon } from '../ui/icons.js';

// Reihen je Blatt: beidseitig stehen zwei Kärtchen nebeneinander, gefaltet belegt eines die Reihe.
export const CARD_ROWS = { gross: 4, klein: 8 };

/**
 * Verteilt die Karten auf Seiten. Jede Seite ist eine Liste von Feldern, zeilenweise zu je zwei:
 * { side: 'la' | 'de', card } oder null (leer). Beim beidseitigen Druck (Wenden an der langen
 * Kante) ist die Rückseite spiegelbildlich, damit Deutsch hinter Latein liegt.
 */
export function cardPages(cards, { size = 'gross', mode = 'duplex' } = {}) {
  const rows = CARD_ROWS[size];
  const perPage = mode === 'duplex' ? rows * 2 : rows;
  const pages = [];
  for (let start = 0; start < cards.length; start += perPage) {
    const chunk = cards.slice(start, start + perPage);
    if (mode === 'falten') {
      pages.push(chunk.flatMap((card) => [{ side: 'la', card }, { side: 'de', card }]));
      continue;
    }
    const slots = Array.from({ length: perPage }, (_, i) => chunk[i] ?? null);
    pages.push(slots.map((card) => card && { side: 'la', card }));
    pages.push(slots.map((_, i) => slots[i ^ 1] && { side: 'de', card: slots[i ^ 1] }));
  }
  return pages;
}

function cardElement(field) {
  if (!field) return h('div', { class: 'vcard empty' });
  const { side, card } = field;
  return h(
    'div',
    { class: `vcard ${side}` },
    side === 'la'
      ? [h('p', { class: 'latin', lang: 'la' }, card.la), card.k ? h('p', { class: 'vcard-kind' }, card.k) : null]
      : h('p', {}, card.de)
  );
}

/** Einstellungen, Vorschau und Druckknopf. cards: [{ la, de, k }] */
export function cardsView(cards, { onBack } = {}) {
  const state = { size: 'gross', mode: 'duplex' };
  const pages = h('div');
  const hint = h('p', { class: 'hint no-print' });

  function draw() {
    clear(
      pages,
      h(
        'div',
        { class: `card-pages ${state.size} ${state.mode}` },
        cardPages(cards, state).map((page) => h('div', { class: 'card-page' }, page.map(cardElement)))
      )
    );
    hint.textContent =
      state.mode === 'duplex'
        ? 'Im Druckdialog „Beidseitig, an der langen Kante wenden“ wählen, Skalierung 100 %. Dann steht die Bedeutung hinter dem Wort.'
        : 'Einseitig drucken, Streifen ausschneiden und an der mittleren Linie nach hinten falten.';
  }

  const choice = (label, key, options) =>
    h(
      'div',
      { class: 'field' },
      h('span', {}, label),
      chipGroup({
        label,
        options,
        selected: state[key],
        onChange: (value) => {
          state[key] = value;
          draw();
        }
      })
    );

  draw();
  return h(
    'section',
    { class: 'vcards' },
    h(
      'div',
      { class: 'no-print' },
      h(
        'div',
        { class: 'form-row' },
        choice('Größe', 'size', [{ value: 'gross', label: 'Groß' }, { value: 'klein', label: 'Klein' }]),
        choice('Druck', 'mode', [{ value: 'duplex', label: 'Beidseitig' }, { value: 'falten', label: 'Zum Falten' }])
      ),
      h(
        'div',
        { class: 'button-row' },
        h('button', { type: 'button', class: 'button primary', onclick: () => window.print() }, icon('worksheet'), `${cards.length} Kärtchen drucken`),
        onBack ? h('button', { type: 'button', class: 'button quiet', onclick: onBack }, 'Zurück') : null
      )
    ),
    hint,
    pages
  );
}
