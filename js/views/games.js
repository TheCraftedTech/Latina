// Lernspiele für die ganze Klasse.
import { h, clear, chipGroup, latin } from '../ui/dom.js';
import { pageHead } from '../ui/page.js';
import { lessonNotice } from '../ui/lesson-notice.js';
import { icon } from '../ui/icons.js';
import { createRandom } from '../core/random.js';
import { TOPICS } from '../exercises/catalog.js';
import { buildSession } from '../exercises/session.js';
import { renderQuestion } from '../exercises/ui/render.js';
import { memoryPairs, rollForm, tugMove, PAIR_KINDS, TUG_GOAL } from '../games/logic.js';
import { frame } from './board/frame.js';
import * as quizwall from './board/quizwall.js';
import * as detective from './board/detective.js';
import * as sorting from './board/sorting.js';
import * as picker from './board/picker.js';

const TEAMS = ['Team Romulus', 'Team Remus'];
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const MISMATCH_MS = 1500;

const GAMES = [
  { id: 'quizwand', icon: 'wall', title: 'Quizwand', text: 'Bis zu vier Teams wählen Felder nach Thema und Punkten.' },
  { id: 'detektiv', icon: 'search', title: 'Satz-Detektiv', text: 'Die Klasse markiert Subjekt, Prädikat und Objekte mit Farben.' },
  { id: 'sortieren', icon: 'boxes', title: 'Sortierkisten', text: 'Wörter nach Deklination, Konjugation, Genus oder Zeit einsortieren.' },
  { id: 'tauziehen', icon: 'rope', title: 'Tauziehen', text: 'Zwei Teams antworten abwechselnd. Jede richtige Antwort zieht das Seil ein Stück herüber.' },
  { id: 'paare', icon: 'cards', title: 'Paare finden', text: 'Lateinische Karten und ihre Bedeutung aufdecken – allein oder gegeneinander.' },
  { id: 'wuerfel', icon: 'dice', title: 'Formenwürfel', text: 'Ein Wort, eine Vorgabe: Die Klasse bildet die Form, dann wird aufgedeckt.' },
  { id: 'los', icon: 'person', title: 'Wer ist dran?', text: 'Namen auslosen, ohne dass jemand zweimal drankommt.' }
];

const settingsOf = (store) => ({
  ...store.settings,
  tenses: store.settings.tenses.length ? store.settings.tenses : ['praesens'],
  declensions: store.settings.declensions.length ? store.settings.declensions : ['a', 'o', 'kons']
});

// ---------- Tauziehen ----------

function tug({ data, store }) {
  // Bei einer aktiven Lektion geht es zuerst um ihre Vokabeln.
  let topic = store.settings.lesson ? 'vokabeln' : 'personalendungen';
  let state;
  let queue = [];
  const stage = h('div');

  function setup() {
    clear(
      stage,
      h('h2', {}, 'Worum geht es?'),
      chipGroup({
        label: 'Thema',
        className: 'topic-grid',
        options: TOPICS.filter((t) => t.types.includes('mc')).map((t) => ({ value: t.id, label: t.title })),
        selected: topic,
        onChange: (value) => { topic = value; }
      }),
      h('p', {}, `Wer zuerst ${TUG_GOAL} Schritte Vorsprung hat, gewinnt.`),
      h('button', { type: 'button', class: 'button primary big', onclick: start }, icon('play'), 'Spiel starten')
    );
  }

  function nextQuestion() {
    if (!queue.length) queue = buildSession({ topic, type: 'mc', count: 20 }, data, settingsOf(store), createRandom());
    return queue.shift();
  }

  function start() {
    state = { position: 0, turn: 0, winner: null };
    queue = [];
    turn();
  }

  function rope() {
    const steps = [];
    for (let i = -TUG_GOAL; i <= TUG_GOAL; i += 1) {
      steps.push(h('span', { class: i === state.position ? 'rope-step knot' : Math.abs(i) === TUG_GOAL ? 'rope-step goal' : 'rope-step' }));
    }
    const offset = state.position === 0 ? 'in der Mitte' : `${Math.abs(state.position)} Schritte bei ${TEAMS[state.position < 0 ? 0 : 1]}`;
    return h('div', { class: 'rope', role: 'img', 'aria-label': `Seil: ${offset}` }, steps);
  }

  function scoreboard(activeTeam) {
    const team = (i) => h('div', { class: `team team-${i} ${activeTeam === i ? 'active' : ''}` }, TEAMS[i]);
    return h('div', { class: 'tug-board' }, team(0), rope(), team(1));
  }

  function turn() {
    const question = nextQuestion();
    let board = scoreboard(state.turn);
    const after = h('div', { class: 'button-row question-controls', 'aria-live': 'polite' });
    const onDone = ({ correct }) => {
      const team = state.turn;
      state = tugMove(state, correct);
      // Bis „Weiter“ bleibt das Team hervorgehoben, das gerade geantwortet hat.
      const fresh = scoreboard(team);
      board.replaceWith(fresh);
      board = fresh;
      const next = h(
        'button',
        { type: 'button', class: 'button primary big', onclick: state.winner === null ? turn : win },
        state.winner === null ? `Weiter: ${TEAMS[state.turn]}` : 'Sieger ansehen',
        icon('next')
      );
      clear(after, h('p', { class: 'tug-verdict' }, correct ? `Richtig! ${TEAMS[team]} zieht.` : question.explanation), next);
      next.focus({ preventScroll: true });
    };
    clear(
      stage,
      board,
      h('p', { class: 'session-count' }, `${TEAMS[state.turn]} ist dran`),
      h('div', { class: 'tabula' }, renderQuestion(question, onDone)),
      after
    );
  }

  function win() {
    clear(
      stage,
      scoreboard(state.winner),
      h(
        'div',
        { class: 'tabula result' },
        h('p', { class: 'result-score' }, 'Victoria!'),
        h('h2', {}, `${TEAMS[state.winner]} gewinnt.`),
        h(
          'div',
          { class: 'button-row result-actions' },
          h('button', { type: 'button', class: 'button primary big', onclick: start }, icon('refresh'), 'Noch einmal'),
          h('button', { type: 'button', class: 'button big', onclick: setup }, 'Anderes Thema')
        )
      )
    );
  }

  setup();
  return frame('Tauziehen', stage);
}

// ---------- Paare finden ----------

function memory({ data, store }) {
  let kind = store.settings.lesson ? 'vokabeln' : 'verben';
  let players = '2';
  let timer = null;
  const stage = h('div');

  function setup() {
    clear(
      stage,
      h('h2', {}, 'Karten'),
      chipGroup({ label: 'Karten', options: PAIR_KINDS, selected: kind, onChange: (v) => { kind = v; } }),
      h('h2', {}, 'Wer spielt?'),
      chipGroup({
        label: 'Wer spielt?',
        options: [{ value: '1', label: 'Alle zusammen' }, { value: '2', label: 'Zwei Teams' }],
        selected: players,
        onChange: (v) => { players = v; }
      }),
      h('p', {}),
      h('button', { type: 'button', class: 'button primary big', onclick: start }, icon('play'), 'Spiel starten')
    );
  }

  function start() {
    clearTimeout(timer);
    const rng = createRandom();
    const pairs = memoryPairs(kind, data, settingsOf(store), rng);
    const cards = rng.shuffle(
      pairs.flatMap((pair, id) => [
        { id, text: pair.latin, latin: true },
        { id, text: pair.german, latin: false }
      ])
    );
    const scores = [0, 0];
    let team = 0;
    let open = [];
    let found = 0;
    let moves = 0;
    const status = h('div', { class: 'memory-status', 'aria-live': 'polite' });

    function drawStatus() {
      if (found === pairs.length) {
        const verdict =
          players === '1'
            ? `Alle Paare in ${moves} Zügen gefunden.`
            : scores[0] === scores[1]
              ? 'Unentschieden!'
              : `${TEAMS[scores[0] > scores[1] ? 0 : 1]} gewinnt!`;
        clear(
          status,
          h('h2', {}, verdict),
          h(
            'div',
            { class: 'button-row result-actions' },
            h('button', { type: 'button', class: 'button primary', onclick: start }, icon('refresh'), 'Neue Karten'),
            h('button', { type: 'button', class: 'button', onclick: setup }, 'Einstellungen')
          )
        );
        return;
      }
      clear(
        status,
        players === '1'
          ? h('p', {}, `Züge: ${moves} · Paare: ${found} von ${pairs.length}`)
          : TEAMS.map((name, i) =>
              h('span', { class: `team team-${i} ${i === team ? 'active' : ''}` }, `${name}: ${scores[i]}`)
            )
      );
    }

    const buttons = cards.map((card, i) => {
      const button = h('button', { type: 'button', class: 'memory-card', 'data-pair': card.id, onclick: () => flip(i) });
      return button;
    });

    function face(i, up) {
      const card = cards[i];
      const button = buttons[i];
      button.classList.toggle('open', up);
      button.setAttribute('aria-label', up ? card.text : `Karte ${NUMERALS[i]}, verdeckt`);
      clear(button, up ? h('span', { class: card.latin ? 'latin' : '' }, card.text) : h('span', { class: 'memory-back' }, NUMERALS[i]));
    }

    function flip(i) {
      if (open.length === 2 || open.includes(i) || buttons[i].classList.contains('found')) return;
      face(i, true);
      open.push(i);
      if (open.length < 2) return;
      moves += 1;
      const [a, b] = open;
      if (cards[a].id === cards[b].id) {
        for (const j of open) {
          buttons[j].classList.add('found');
          buttons[j].disabled = true;
        }
        scores[team] += 1;
        found += 1;
        open = [];
        drawStatus();
        return;
      }
      timer = setTimeout(() => {
        for (const j of open) face(j, false);
        open = [];
        if (players === '2') team = 1 - team;
        drawStatus();
      }, MISMATCH_MS);
    }

    cards.forEach((_, i) => face(i, false));
    drawStatus();
    clear(stage, status, h('div', { class: 'memory-grid' }, buttons));
  }

  setup();
  return { node: frame('Paare finden', stage), cleanup: () => clearTimeout(timer) };
}

// ---------- Formenwürfel ----------

function dice({ data, store }) {
  let mode = 'verben';
  const rng = createRandom();
  const stage = h('div', { class: 'tabula dice', 'aria-live': 'polite' });
  let current = null;

  function roll() {
    current = rollForm(mode, data, settingsOf(store), rng);
    draw(false);
  }

  function draw(revealed) {
    clear(
      stage,
      h('p', { class: 'question-latin latin', lang: 'la' }, current.word),
      h('p', { class: 'question-context' }, current.meaning),
      h('div', { class: 'dice-row' }, current.dice.map((value) => h('span', { class: 'die' }, value))),
      h(
        'div',
        { class: 'dice-solution' },
        revealed
          ? [
              h('p', { class: 'question-latin' }, latin(current.form)),
              current.german ? h('p', { class: 'question-context' }, current.german) : null
            ]
          : h('p', { class: 'dice-hidden' }, '?')
      ),
      h(
        'div',
        { class: 'button-row question-controls' },
        h('button', { type: 'button', class: 'button big', disabled: revealed, onclick: () => draw(true) }, 'Aufdecken'),
        h('button', { type: 'button', class: 'button primary big', onclick: roll }, icon('dice'), 'Neu würfeln')
      )
    );
  }

  const modes = chipGroup({
    label: 'Wortart',
    options: [{ value: 'verben', label: 'Verben' }, { value: 'nomen', label: 'Nomen' }],
    selected: mode,
    onChange: (value) => { mode = value; roll(); }
  });
  roll();
  return frame('Formenwürfel', h('div', { class: 'section game-modes' }, modes), stage);
}

const RUN = {
  tauziehen: tug,
  paare: memory,
  wuerfel: dice,
  quizwand: quizwall.render,
  detektiv: detective.render,
  sortieren: sorting.render,
  los: picker.render
};

export function render(ctx, { args }) {
  const run = RUN[args[0]];
  if (run) return run(ctx);
  return h(
    'div',
    {},
    pageHead('Lernspiele', 'Spiele und Aktionen für die ganze Klasse an der Tafel.'),
    lessonNotice(ctx.data, ctx.store),
    h(
      'ul',
      { class: 'overview' },
      GAMES.map((game) =>
        h(
          'li',
          {},
          h('a', { class: 'link-card', href: `#/spiele/${game.id}` }, icon(game.icon), h('div', {}, h('strong', {}, game.title), h('span', {}, game.text)))
        )
      )
    )
  );
}
