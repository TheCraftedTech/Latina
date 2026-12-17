// Quizwand: Themen als Spalten, Punkte als Zeilen, zwei bis vier Teams.
import { h, clear, chipGroup } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { renderQuestion } from '../../exercises/ui/render.js';
import { quizBoard, quizMove, quizTopics, leaders, MAX_CATEGORIES } from '../../games/board.js';
import { frame, playing } from './frame.js';

export const TEAM_NAMES = ['Romulus', 'Remus', 'Minerva', 'Mars'];
const DEFAULT_CATEGORIES = ['personalendungen', 'konjugationen', 'deklinationen', 'kasus'];

export function render({ data, store }) {
  let categories = store.settings.lesson ? ['vokabeln', ...DEFAULT_CATEGORIES.slice(0, 3)] : [...DEFAULT_CATEGORIES];
  let teams = 2;
  const stage = h('div');

  function setup() {
    playing(false);
    const hint = h('p', { class: 'hint', role: 'status' });
    const start = h('button', { type: 'button', class: 'button primary big', id: 'quiz-start', onclick: play }, icon('play'), 'Spiel starten');
    const check = () => {
      const tooMany = categories.length > MAX_CATEGORIES;
      start.disabled = tooMany;
      hint.textContent = tooMany ? `Höchstens ${MAX_CATEGORIES} Themen.` : `${categories.length} Themen, je vier Felder.`;
    };
    clear(
      stage,
      h('h2', {}, 'Themen (bis zu fünf)'),
      chipGroup({
        label: 'Themen',
        className: 'topic-grid',
        multiple: true,
        options: quizTopics().map((t) => ({ value: t.id, label: t.title })),
        selected: categories,
        onChange: (value) => { categories = value; check(); }
      }),
      h('h2', {}, 'Teams'),
      chipGroup({
        label: 'Teams',
        options: [2, 3, 4].map((n) => ({ value: String(n), label: String(n) })),
        selected: String(teams),
        onChange: (value) => { teams = Number(value); }
      }),
      hint,
      start
    );
    check();
  }

  function play() {
    const order = quizTopics().map((t) => t.id).filter((id) => categories.includes(id));
    const board = quizBoard(order, data, store.settings, Date.now());
    let state = { scores: Array(teams).fill(0), turn: 0 };
    const used = new Set();
    playing(true);

    const scoreboard = (active) =>
      h(
        'div',
        { class: 'quiz-scores' },
        state.scores.map((score, i) =>
          h('div', { class: `team team-${i} ${active === i ? 'active' : ''}` }, `${TEAM_NAMES[i]}: ${score}`)
        )
      );

    const quit = () => h('button', { type: 'button', class: 'button quiet', onclick: setup }, 'Spiel beenden');

    function wall() {
      if (used.size === board.length * board[0].tiles.length) return finish();
      clear(
        stage,
        scoreboard(state.turn),
        h('p', { class: 'session-count', role: 'status' }, `Team ${TEAM_NAMES[state.turn]} wählt ein Feld.`),
        h(
          'div',
          { class: 'quiz-wall', style: `--columns: ${board.length}` },
          board.map((category) => h('h2', { class: 'quiz-category' }, category.title)),
          // Zeilenweise, damit gleiche Punkte nebeneinander stehen.
          board[0].tiles.map((_, row) =>
            board.map((category, column) => {
              const key = `${column}-${row}`;
              const { points } = category.tiles[row];
              return h(
                'button',
                {
                  type: 'button',
                  class: 'quiz-tile',
                  'data-tile': key,
                  disabled: used.has(key),
                  'aria-label': `${category.title}, ${points} Punkte${used.has(key) ? ', schon gespielt' : ''}`,
                  onclick: () => ask(key, category, category.tiles[row])
                },
                used.has(key) ? '–' : String(points)
              );
            })
          )
        ),
        h('div', { class: 'button-row' }, quit())
      );
      return undefined;
    }

    function ask(key, category, tile) {
      const after = h('div', { class: 'button-row question-controls', 'aria-live': 'polite' });
      const team = state.turn;
      const onDone = ({ correct }) => {
        used.add(key);
        state = quizMove(state, correct, tile.points);
        const next = h('button', { type: 'button', class: 'button primary big', onclick: wall }, 'Zurück zur Wand', icon('next'));
        clear(
          after,
          h('p', { class: 'tug-verdict' }, correct ? `Richtig! ${tile.points} Punkte für ${TEAM_NAMES[team]}.` : tile.question.explanation),
          next
        );
        next.focus({ preventScroll: true });
      };
      clear(
        stage,
        scoreboard(team),
        h('p', { class: 'session-count' }, `${category.title} · ${tile.points} Punkte · Team ${TEAM_NAMES[team]}`),
        h('div', { class: 'tabula' }, renderQuestion(tile.question, onDone)),
        after
      );
    }

    function finish() {
      const best = leaders(state.scores);
      clear(
        stage,
        scoreboard(null),
        h(
          'div',
          { class: 'tabula result' },
          h('p', { class: 'result-score' }, 'Victoria!'),
          h('h2', {}, best.length > 1 ? `Unentschieden: ${best.map((i) => TEAM_NAMES[i]).join(' und ')}` : `Team ${TEAM_NAMES[best[0]]} gewinnt.`),
          h(
            'div',
            { class: 'button-row result-actions' },
            h('button', { type: 'button', class: 'button primary big', onclick: play }, icon('refresh'), 'Neue Wand'),
            h('button', { type: 'button', class: 'button big', onclick: setup }, 'Themen ändern')
          )
        )
      );
    }

    wall();
  }

  setup();
  return { node: frame('Quizwand', stage), cleanup: () => playing(false) };
}
