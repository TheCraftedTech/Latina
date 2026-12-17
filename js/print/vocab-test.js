// Vokabeltest zum Ausdrucken: eine oder zwei Gruppen, auf Wunsch mit Lösungsblättern.
import { h, clear, chipGroup } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { createRandom } from '../core/random.js';
import { sheetHead } from './sheet.js';

export const TEST_SIZES = [10, 15, 20, 0]; // 0: alle
const DIRECTION_NAMES = { la: 'Latein → Deutsch', de: 'Deutsch → Latein', mix: 'Gemischt' };

/**
 * Stellt die Tests zusammen. Beide Gruppen bekommen dieselben Wörter in derselben Richtung,
 * nur in anderer Reihenfolge. cards: [{ la, de }]
 */
export function vocabTests(cards, { direction = 'la', count = 15, groups = 2, seed = 1 } = {}) {
  const rng = createRandom(seed);
  const chosen = rng.sample(cards, count || cards.length);
  const items = chosen.map((card, i) => {
    const from = direction === 'mix' ? (i % 2 ? 'de' : 'la') : direction;
    return { from, question: from === 'la' ? card.la : card.de, answer: from === 'la' ? card.de : card.la };
  });
  const first = rng.shuffle(items);
  if (groups < 2) return [{ group: '', items: first }];
  let second = rng.shuffle(items);
  // Gleiche Reihenfolge wäre sinnlos: dann um eine Stelle weiterrücken.
  if (items.length > 1 && second.every((item, i) => item === first[i])) second = [...second.slice(1), second[0]];
  return [
    { group: 'A', items: first },
    { group: 'B', items: second }
  ];
}

function testSheet(title, { group, items }, solved) {
  const heading = [solved ? 'Lösungen' : 'Vokabeltest', title, group ? `Gruppe ${group}` : ''].filter(Boolean).join(' · ');
  return h(
    'article',
    { class: `sheet vtest${solved ? ' solved' : ''}` },
    sheetHead(heading, { nameLine: !solved }),
    h(
      'table',
      { class: 'vtest-table' },
      h(
        'tbody',
        {},
        items.map((item, i) =>
          h(
            'tr',
            {},
            h('td', { class: 'vtest-nr' }, `${i + 1}.`),
            h('th', { scope: 'row', class: item.from === 'la' ? 'latin' : null, lang: item.from === 'la' ? 'la' : null }, item.question),
            h('td', { class: item.from === 'de' ? 'latin' : null }, solved ? item.answer : '')
          )
        )
      )
    ),
    solved ? null : h('p', { class: 'vtest-score' }, `Punkte: ______ / ${items.length}        Note: ______`)
  );
}

/** Einstellungen, Vorschau und Druckknopf. */
export function testView(cards, { title, onBack } = {}) {
  const state = { direction: 'la', count: cards.length > 20 ? 20 : 0, groups: 2, solutions: 1, seed: 1 };
  const pages = h('div');
  const print = h('button', { type: 'button', class: 'button primary', onclick: () => window.print() }, icon('worksheet'), 'Test drucken');

  function draw() {
    const tests = vocabTests(cards, state);
    clear(
      pages,
      tests.map((test) => testSheet(title, test, false)),
      state.solutions ? tests.map((test) => testSheet(title, test, true)) : null
    );
  }

  const choice = (label, key, options) =>
    h(
      'div',
      { class: 'field' },
      h('span', {}, label),
      chipGroup({
        label,
        options,
        selected: String(state[key]),
        onChange: (value) => {
          state[key] = key === 'direction' ? value : Number(value);
          draw();
        }
      })
    );

  const sizes = TEST_SIZES.filter((n) => n < cards.length).map((n) => ({ value: String(n), label: n ? String(n) : `Alle (${cards.length})` }));

  draw();
  return h(
    'section',
    {},
    h(
      'div',
      { class: 'no-print' },
      h(
        'div',
        { class: 'form-row' },
        choice('Richtung', 'direction', Object.entries(DIRECTION_NAMES).map(([value, label]) => ({ value, label }))),
        sizes.length > 1 ? choice('Wörter', 'count', sizes) : null
      ),
      h(
        'div',
        { class: 'form-row' },
        choice('Gruppen', 'groups', [{ value: '2', label: 'A und B' }, { value: '1', label: 'Eine' }]),
        choice('Lösungsblatt', 'solutions', [{ value: '1', label: 'Ja' }, { value: '0', label: 'Nein' }])
      ),
      h(
        'div',
        { class: 'button-row' },
        print,
        h('button', { type: 'button', class: 'button', onclick: () => { state.seed += 1; draw(); } }, icon('refresh'), 'Neu mischen'),
        onBack ? h('button', { type: 'button', class: 'button quiet', onclick: onBack }, 'Zurück') : null
      )
    ),
    pages
  );
}
