// Satz-Detektiv: Die Klasse markiert die Satzglieder mit Farben.
import { h, clear } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { createRandom } from '../../core/random.js';
import { frame, playing } from './frame.js';

export function render({ data }) {
  const { roles, sentences } = data.sentences;
  const queue = createRandom().shuffle(sentences);
  const stage = h('div');
  let index = 0;
  let marker = roles[0].id;

  const role = (id) => roles.find((r) => r.id === id);

  function show() {
    const sentence = queue[index % queue.length];
    const marks = sentence.parts.map(() => null);
    let checked = false;

    const question = h('p', { class: 'detective-question', role: 'status' });
    const result = h('div', { class: 'detective-result', 'aria-live': 'polite' });
    const check = h('button', { type: 'button', class: 'button primary big', id: 'detective-check', disabled: true, onclick: solve }, icon('check'), 'Prüfen');

    const palette = h(
      'div',
      { class: 'detective-palette', role: 'group', 'aria-label': 'Marker' },
      roles.map((r) =>
        h('button', { type: 'button', class: `chip marker role-${r.id}`, 'data-role': r.id, onclick: () => choose(r.id) }, r.name)
      )
    );

    function choose(id) {
      marker = id;
      for (const button of palette.children) button.setAttribute('aria-pressed', String(button.dataset.role === id));
      question.textContent = `${role(id).name}: ${role(id).question}`;
    }

    const parts = sentence.parts.map((part, i) =>
      h('button', { type: 'button', class: 'detective-part', onclick: () => mark(i) })
    );

    function draw(i) {
      const chosen = marks[i];
      const right = sentence.parts[i].role;
      const wrong = checked && chosen !== right;
      parts[i].className = `detective-part${chosen ? ` role-${chosen}` : ''}${checked ? (wrong ? ' is-wrong' : ' is-right') : ''}`;
      clear(
        parts[i],
        h('span', { class: 'latin', lang: 'la' }, sentence.parts[i].text),
        h('span', { class: 'detective-label' }, chosen ? role(chosen).name : '?'),
        wrong ? h('span', { class: 'detective-correct' }, `richtig: ${role(right).name}`) : null
      );
    }

    function mark(i) {
      if (checked) return;
      marks[i] = marks[i] === marker ? null : marker;
      draw(i);
      check.disabled = marks.includes(null);
    }

    function solve() {
      checked = true;
      parts.forEach((_, i) => draw(i));
      const right = marks.filter((m, i) => m === sentence.parts[i].role).length;
      const next = h('button', { type: 'button', class: 'button primary big', id: 'detective-next', onclick: () => { index += 1; show(); } }, 'Nächster Satz', icon('next'));
      check.hidden = true;
      clear(
        result,
        h('p', { class: 'detective-score' }, `${right} von ${marks.length} richtig.`),
        h('p', { class: 'detective-translation' }, sentence.de),
        next
      );
      next.focus({ preventScroll: true });
    }

    clear(
      stage,
      h('p', { class: 'session-count' }, `Satz ${(index % queue.length) + 1} von ${queue.length} · Marker wählen, dann Wort antippen`),
      palette,
      question,
      h('div', { class: 'tabula detective-sentence' }, parts),
      h('div', { class: 'button-row question-controls' }, check),
      result
    );
    parts.forEach((_, i) => draw(i));
    choose(marker);
  }

  show();
  playing(true);
  return { node: frame('Satz-Detektiv', stage), cleanup: () => playing(false) };
}
