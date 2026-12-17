// Wer ist dran? Namen auslosen; sie bleiben auf diesem Gerät.
import { h, clear } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { createRandom } from '../../core/random.js';
import { parseNames, drawName } from '../../games/board.js';
import { frame } from './frame.js';

export function render({ store }) {
  const rng = createRandom();
  let drawn = [];
  const list = h('textarea', { id: 'picker-names', rows: '8', spellcheck: 'false', placeholder: 'Anna\nBen\nCem' });
  list.value = store.settings.names ?? '';

  const name = h('p', { class: 'picker-name', role: 'status' });
  const count = h('p', { class: 'session-count' });
  const draw = h('button', { type: 'button', class: 'button primary big', id: 'picker-draw', onclick: () => next() }, icon('dice'), 'Auslosen');
  const reset = h('button', { type: 'button', class: 'button quiet', onclick: () => { drawn = []; update(); } }, 'Von vorn');

  function update() {
    const names = parseNames(list.value);
    drawn = drawn.filter((n) => names.includes(n));
    draw.disabled = !names.length;
    count.textContent = names.length ? `${drawn.length} von ${names.length} ${drawn.length === 1 ? 'war' : 'waren'} schon dran.` : 'Trage zuerst Namen ein.';
    if (!drawn.length) clear(name, '?');
  }

  function next() {
    const result = drawName(parseNames(list.value), drawn, rng);
    drawn = result.drawn;
    update();
    if (result.name) clear(name, result.name);
  }

  list.addEventListener('input', () => {
    store.updateSettings({ names: list.value });
    update();
  });
  update();

  return frame(
    'Wer ist dran?',
    h(
      'div',
      { class: 'picker' },
      h('div', { class: 'tabula picker-stage' }, name, count, h('div', { class: 'button-row question-controls' }, draw, reset)),
      h(
        'div',
        {},
        h('label', { class: 'field' }, h('span', {}, 'Namen, je Zeile einer'), list),
        h('p', { class: 'hint' }, 'Die Namen werden nur in diesem Browser gespeichert und nirgends hingeschickt. An einem gemeinsam genutzten Gerät genügen Vornamen.')
      )
    )
  );
}
