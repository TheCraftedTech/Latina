// Sortierkisten: Karte antippen, dann die Kiste.
import { h, clear, chipGroup } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { createRandom } from '../../core/random.js';
import { sortRound, SORT_KINDS } from '../../games/board.js';
import { frame, playing } from './frame.js';

export function render({ data, store }) {
  let kind = 'deklination';
  const rng = createRandom();
  const stage = h('div');

  function start() {
    const round = sortRound(kind, data, store.settings, rng);
    const placed = new Map(); // Karte -> Kiste
    let selected = null;
    let checked = false;
    const board = h('div');
    const status = h('p', { class: 'sort-status', role: 'status' });
    const check = h('button', { type: 'button', class: 'button primary big', id: 'sort-check', onclick: solve }, icon('check'), 'Prüfen');
    const actions = h('div', { class: 'button-row question-controls' });

    function card(item) {
      const wrong = checked && placed.get(item.id) !== item.box;
      return h(
        'button',
        {
          type: 'button',
          class: `sort-card latin${selected === item.id ? ' selected' : ''}${checked ? (wrong ? ' is-wrong' : ' is-right') : ''}`,
          lang: 'la',
          'data-card': String(item.id),
          'aria-pressed': String(selected === item.id),
          onclick: (event) => {
            event.stopPropagation();
            if (checked) return;
            if (placed.has(item.id)) {
              placed.delete(item.id);
              selected = item.id;
            } else selected = selected === item.id ? null : item.id;
            draw();
          }
        },
        item.text
      );
    }

    function put(box) {
      if (selected === null || checked) return;
      placed.set(selected, box);
      // Gleich die nächste Karte wählen: an der Tafel spart das jeden zweiten Tipp.
      selected = round.items.find((item) => !placed.has(item.id))?.id ?? null;
      draw();
    }

    function draw() {
      const open = round.items.filter((item) => !placed.has(item.id));
      clear(
        board,
        h('div', { class: 'sort-pool' }, open.map(card)),
        h(
          'div',
          { class: 'sort-boxes', style: `--boxes: ${round.boxes.length}` },
          round.boxes.map((box) =>
            h(
              'section',
              { class: 'sort-box', 'data-box': box.id, onclick: () => put(box.id) },
              h('button', { type: 'button', class: 'sort-title', onclick: (event) => { event.stopPropagation(); put(box.id); } }, box.name),
              h('div', { class: 'sort-content' }, round.items.filter((item) => placed.get(item.id) === box.id).map(card))
            )
          )
        )
      );
      check.disabled = open.length > 0;
    }

    function solve() {
      checked = true;
      selected = null;
      const wrong = round.items.filter((item) => placed.get(item.id) !== item.box);
      draw();
      status.textContent = wrong.length
        ? `${round.items.length - wrong.length} von ${round.items.length} richtig. Die falschen Karten sind gestrichelt.`
        : 'Alles richtig!';
      clear(
        actions,
        wrong.length
          ? h(
              'button',
              {
                type: 'button',
                class: 'button big',
                id: 'sort-retry',
                onclick: () => {
                  checked = false;
                  for (const item of wrong) placed.delete(item.id);
                  selected = wrong[0].id;
                  status.textContent = '';
                  clear(actions, check);
                  draw();
                }
              },
              'Falsche noch einmal'
            )
          : null,
        h('button', { type: 'button', class: 'button primary big', onclick: start }, icon('refresh'), 'Neue Karten')
      );
    }

    selected = round.items[0]?.id ?? null;
    clear(actions, check);
    clear(stage, board, status, actions);
    draw();
  }

  const modes = chipGroup({
    label: 'Sortieren nach',
    options: SORT_KINDS,
    selected: kind,
    onChange: (value) => { kind = value; start(); }
  });
  start();
  playing(true);
  return { node: frame('Sortierkisten', h('div', { class: 'section game-modes' }, modes), stage), cleanup: () => playing(false) };
}
