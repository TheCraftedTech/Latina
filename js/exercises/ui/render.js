// Zeigt eine Aufgabe an. onDone wird genau einmal mit { correct, right, total } aufgerufen.
import { h, latin } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { tableElement } from '../../ui/table.js';
import { createBoard } from './board.js';
import { createConnect } from './connect.js';

/** Antworten ohne Rücksicht auf Längenzeichen, Großschreibung und Bindestrich vergleichen. */
export const normalize = (text) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^-/, '').replace(/\s+/g, ' ').trim();

function heading(question) {
  return [
    h('h2', { class: 'question-prompt' }, question.prompt),
    question.context && question.type !== 'mc' ? h('p', { class: 'question-sentence latin', lang: 'la' }, question.context) : null
  ];
}

function marked(text, highlight) {
  const at = highlight ? text.indexOf(highlight) : -1;
  if (at < 0) return text;
  return [text.slice(0, at), h('mark', {}, highlight), text.slice(at + highlight.length)];
}

function multipleChoice(question, done) {
  const display = question.latin
    ? h('p', { class: 'question-latin latin', lang: 'la' }, marked(question.latin, question.highlight))
    : null;
  const buttons = question.options.map((option, i) =>
    h(
      'button',
      {
        type: 'button',
        class: 'option',
        'data-option': String(i + 1),
        onclick: () => {
          const correct = i === question.answer;
          buttons.forEach((button, j) => {
            button.disabled = true;
            if (j === question.answer) button.classList.add('is-right');
          });
          if (!correct) buttons[i].classList.add('is-wrong');
          buttons[question.answer].prepend(icon('check'));
          if (!correct) buttons[i].prepend(icon('cross'));
          // Nach der Antwort die Endung rot hervorheben.
          if (question.solutionForm) display.replaceChildren(latin(question.solutionForm));
          done({ correct, right: correct ? 1 : 0, total: 1 });
        }
      },
      h('kbd', { 'aria-hidden': 'true' }, i + 1),
      h('span', {}, option)
    )
  );
  return [
    heading(question),
    display,
    question.context ? h('p', { class: 'question-context' }, question.context) : null,
    h('div', { class: `options options-${question.options.length}` }, buttons)
  ];
}

/** Gemeinsame Leiste „Prüfen / Auflösen“ für Aufgaben mit mehreren Feldern. */
function controls(run) {
  const check = h('button', { type: 'button', class: 'button primary big', disabled: true, 'data-check': true }, icon('check'), 'Prüfen');
  const reveal = h('button', { type: 'button', class: 'button quiet' }, 'Lösung zeigen');
  const bar = h('div', { class: 'button-row question-controls' }, check, reveal);
  const finish = (options) => {
    bar.remove();
    run(options);
  };
  check.addEventListener('click', () => finish({}));
  reveal.addEventListener('click', () => finish({ reveal: true }));
  return { bar, setReady: (ready) => { check.disabled = !ready; } };
}

const scored = (done) => ({ right, total }) => done({ correct: right === total, right, total });

function assign(question, done) {
  const slots = question.slots.map((slot) => ({
    name: slot.label,
    expected: slot.answer,
    element: h('button', { type: 'button', class: question.tilesLatin ? 'slot latin' : 'slot' })
  }));
  let board;
  const control = controls((options) => scored(done)(board.check(options)));
  board = createBoard({ slots, tiles: question.tiles, tilesLatin: question.tilesLatin, onChange: control.setReady });
  return [
    heading(question),
    h(
      'ul',
      { class: 'assign' },
      question.slots.map((slot, i) =>
        h('li', {}, h('span', { class: slot.latinLabel ? 'assign-label latin' : 'assign-label' }, slot.label), slots[i].element)
      )
    ),
    board.bank,
    control.bar
  ];
}

function tableFill(question, done) {
  const blank = new Set(question.blanks.map(String));
  const slots = [];
  const table = tableElement(question.table, {
    renderCell(cell, r, c) {
      if (!blank.has(String([r, c]))) return latin(cell);
      const element = h('button', { type: 'button', class: 'slot latin' });
      slots.push({ name: `${question.table.columns[c]}, ${question.table.rows[r].label}`, expected: cell.text, element });
      return element;
    }
  });
  let board;
  const control = controls((options) => scored(done)(board.check(options)));
  board = createBoard({ slots, tiles: question.tiles, tilesLatin: true, onChange: control.setReady });
  return [heading(question), table, board.bank, control.bar];
}

function findErrors(question, done) {
  const marks = new Set();
  const buttons = new Map();
  const table = tableElement(question.shown, {
    renderCell(cell, r, c) {
      const key = String([r, c]);
      const button = h(
        'button',
        {
          type: 'button',
          class: 'slot filled latin',
          'aria-pressed': 'false',
          onclick: () => {
            if (marks.has(key)) marks.delete(key);
            else marks.add(key);
            button.setAttribute('aria-pressed', String(marks.has(key)));
            control.setReady(marks.size > 0);
          }
        },
        cell.text
      );
      buttons.set(key, button);
      return button;
    }
  });
  const errors = new Map(question.errors.map((e) => [String(e.cell), e]));
  const control = controls(({ reveal }) => {
    let found = 0;
    let falseAlarms = 0;
    for (const [key, button] of buttons) {
      button.disabled = true;
      const error = errors.get(key);
      const picked = !reveal && marks.has(key);
      if (error) {
        if (picked) found += 1;
        button.classList.add(picked ? 'is-right' : 'is-wrong');
        button.replaceChildren(h('s', {}, error.shown), h('b', {}, error.correct));
      } else if (picked) {
        falseAlarms += 1;
        button.classList.add('is-wrong');
      }
    }
    const right = Math.max(0, found - falseAlarms);
    done({ correct: found === errors.size && !falseAlarms, right, total: errors.size });
  });
  return [
    heading(question),
    h('p', { class: 'question-context' }, `${question.errors.length} Formen sind falsch.`),
    table,
    control.bar
  ];
}

function gapText(question, done) {
  const input = h('input', {
    type: 'text',
    class: 'gap latin',
    lang: 'la',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    'aria-label': 'Lücke',
    size: String(Math.max(4, ...question.options.map((o) => o.length + 1))),
    oninput: () => control.setReady(Boolean(input.value.trim())),
    onkeydown: (event) => {
      if (event.key !== 'Enter' || !input.value.trim()) return;
      event.preventDefault();
      event.stopPropagation();
      control.bar.querySelector('[data-check]').click();
    }
  });
  const chips = question.options.map((option) =>
    h(
      'button',
      {
        type: 'button',
        class: 'tile latin',
        onclick: () => {
          input.value = option;
          control.setReady(true);
        }
      },
      option
    )
  );
  const solution = h('p', { class: 'gap-solution' });
  const control = controls(({ reveal }) => {
    const correct = !reveal && normalize(input.value) === normalize(question.answer);
    input.disabled = true;
    chips.forEach((chip) => { chip.disabled = true; });
    input.classList.add(correct ? 'is-right' : 'is-wrong');
    if (!correct) {
      solution.append('Richtig ist: ', h('span', { class: 'latin' }, question.before, h('b', {}, question.answer), question.after));
    }
    done({ correct, right: correct ? 1 : 0, total: 1 });
  });
  return [
    heading(question),
    h('p', { class: 'gap-line latin', lang: 'la' }, question.before, input, question.after),
    solution,
    h('div', { class: 'bank', role: 'group', 'aria-label': 'Vorschläge' }, chips),
    control.bar
  ];
}

function connectPairs(question, done) {
  const control = controls((options) => scored(done)(view.check(options)));
  const view = createConnect(question, control.setReady);
  return [heading(question), view.element, control.bar];
}

const RENDERERS = {
  mc: multipleChoice,
  assign,
  connect: connectPairs,
  cloze: gapText,
  table: tableFill,
  build: tableFill,
  errors: findErrors
};

export function renderQuestion(question, onDone) {
  let finished = false;
  const done = (result) => {
    if (finished) return;
    finished = true;
    onDone(result);
  };
  return h('div', { class: `question question-${question.type}` }, RENDERERS[question.type](question, done));
}

/** Kurzfassung der richtigen Lösung (Ergebnisliste und Lösungsblätter). */
export function solutionText(q) {
  if (q.type === 'mc') return q.options[q.answer];
  if (q.type === 'cloze') return `${q.before}${q.answer}${q.after}`;
  if (q.type === 'assign') return q.slots.map((s) => `${s.label}: ${s.answer}`).join(' · ');
  if (q.type === 'connect') return q.pairs.map((p) => `${p.left} – ${p.right}`).join(' · ');
  if (q.type === 'errors') return q.errors.map((e) => `${e.shown} → ${e.correct}`).join(' · ');
  return q.blanks.map(([r, c]) => q.table.rows[r].cells[c].text).join(', ');
}
