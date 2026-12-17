// Die laufende Übungsrunde: nummerierte Fortschrittsleiste, Frage, Rückmeldung, Ergebnis.
import { h, clear } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { createRandom } from '../core/random.js';
import { buildSession, resolveSelection } from '../exercises/session.js';
import { COUNTS, defaultCount, typeName } from '../exercises/catalog.js';
import { renderQuestion, solutionText } from '../exercises/ui/render.js';

const AUTO_ADVANCE_MS = 2500;
const PRAISE = ['Richtig!', 'Optime!', 'Sehr gut!', 'Bene!'];

function fullscreenButton() {
  if (!document.fullscreenEnabled) return null;
  return h(
    'button',
    {
      type: 'button',
      class: 'button quiet',
      onclick: () => {
        const request = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
        request.catch(() => {});
      }
    },
    icon('expand'),
    'Vollbild'
  );
}

export function render({ data, store, navigate }, { query }) {
  const { topic, type } = resolveSelection(query.get('thema'), query.get('art') ?? 'mixed');
  const requested = Number(query.get('n'));
  const count = COUNTS.includes(requested) ? requested : defaultCount(type);
  // „wort“: nur ein unregelmäßiges Wort (oder eine Gruppe) abfragen.
  const single = topic.id === 'formen' ? data.irregular.find((w) => w.id === query.get('wort')) : null;
  const word = topic.id === 'formen' ? query.get('wort') : null;
  const title = `${single ? single.label : topic.title} · ${typeName(type)}`;
  const back = word
    ? `#/grammatik/unregelmaessig${single ? `?wort=${single.id}` : ''}`
    : `#/unterricht?thema=${topic.id}&art=${type}`;

  const root = h('div', { class: 'session' });
  let questions = [];
  let results = [];
  let index = 0;
  let timer = null;
  let nextButton = null;
  let stopped = false;

  const newQuestions = () => buildSession({ topic: topic.id, type, count, word }, data, store.settings, createRandom());

  function begin(list) {
    clearTimeout(timer);
    questions = list;
    results = Array(list.length).fill(null);
    index = 0;
    showQuestion();
  }

  function progress() {
    return h(
      'ol',
      { class: 'progress-steps', 'aria-label': 'Fortschritt' },
      questions.map((_, i) => {
        const result = results[i];
        const state = result ? (result.correct ? 'right' : 'wrong') : i === index ? 'current' : 'open';
        const label = { right: 'richtig', wrong: 'falsch', current: 'aktuell', open: 'offen' }[state];
        return h(
          'li',
          { class: `step-${state}`, 'aria-current': i === index ? 'step' : null, 'aria-label': `Frage ${i + 1}: ${label}` },
          h('span', {}, i + 1),
          result ? icon(result.correct ? 'check' : 'cross') : null
        );
      })
    );
  }

  /** Kopf der Runde: Titel, Fortschritt und Knöpfe – am Laptop in einer Zeile. */
  function header(steps, count) {
    return h(
      'div',
      { class: 'session-head' },
      h('h1', {}, title),
      h(
        'div',
        { class: 'button-row session-actions' },
        fullscreenButton(),
        h('a', { class: 'button quiet', href: back }, icon('cross'), 'Beenden')
      ),
      steps,
      count
    );
  }

  function showQuestion() {
    clearTimeout(timer);
    nextButton = null;
    // Während der Fragen blendet der Laptop Navigation und Fußzeile aus (siehe exercises.css).
    document.body.classList.add('in-session');
    const question = questions[index];
    let steps = progress();
    const feedback = h('div', { class: 'feedback', role: 'status', 'aria-live': 'polite' });

    const onDone = (result) => {
      results[index] = result;
      store.recordAnswer(question.topic, result.correct);
      const fresh = progress();
      steps.replaceWith(fresh);
      steps = fresh;

      const last = index === questions.length - 1;
      nextButton = h(
        'button',
        { type: 'button', class: 'button primary big', onclick: advance },
        last ? 'Ergebnis ansehen' : 'Weiter',
        icon('next')
      );
      const partial = result.total > 1 ? ` ${result.right} von ${result.total} richtig.` : '';
      feedback.className = `feedback ${result.correct ? 'is-right' : 'is-wrong'}`;
      clear(
        feedback,
        h(
          'div',
          {},
          h('strong', {}, icon(result.correct ? 'check' : 'cross'), result.correct ? PRAISE[index % PRAISE.length] : 'Noch nicht richtig.', partial),
          h('p', {}, question.explanation)
        ),
        nextButton
      );
      nextButton.focus({ preventScroll: true });
      nextButton.scrollIntoView({ block: 'nearest' });
      if (result.correct && store.settings.autoAdvance) timer = setTimeout(advance, AUTO_ADVANCE_MS);
    };

    clear(
      root,
      header(steps, h('p', { class: 'session-count' }, `Frage ${index + 1} von ${questions.length}`)),
      h('div', { class: 'tabula' }, renderQuestion(question, onDone)),
      feedback
    );
    window.scrollTo(0, 0);
  }

  function advance() {
    clearTimeout(timer);
    if (stopped) return;
    if (index < questions.length - 1) {
      index += 1;
      showQuestion();
    } else {
      showResult();
    }
  }

  function showResult() {
    nextButton = null;
    document.body.classList.remove('in-session');
    const correct = results.filter((r) => r?.correct).length;
    const wrong = questions.filter((_, i) => !results[i]?.correct);
    store.recordSession({ topic: topic.id, type, total: questions.length, correct });
    const share = correct / questions.length;
    const verdict = share === 1 ? 'Optime! Alles richtig.' : share >= 0.7 ? 'Bene! Gut gemacht.' : 'Weiter üben – das wird.';

    clear(
      root,
      header(progress()),
      h(
        'div',
        { class: 'tabula result' },
        h('p', { class: 'result-score' }, `${correct} von ${questions.length}`),
        h('h2', {}, verdict),
        h(
          'div',
          { class: 'button-row result-actions' },
          h('button', { type: 'button', class: 'button primary big', onclick: () => begin(newQuestions()) }, icon('refresh'), 'Neue Runde'),
          wrong.length
            ? h('button', { type: 'button', class: 'button big', onclick: () => begin(wrong) }, 'Falsche wiederholen')
            : null,
          h('button', { type: 'button', class: 'button big', onclick: () => navigate('#/unterricht') }, 'Anderes Thema')
        )
      ),
      h('h2', {}, 'Alle Fragen'),
      h(
        'ol',
        { class: 'review' },
        questions.map((q, i) =>
          h(
            'li',
            { class: results[i]?.correct ? 'is-right' : 'is-wrong' },
            icon(results[i]?.correct ? 'check' : 'cross'),
            h('div', {},
              h('span', {}, q.prompt, q.latin ? h('span', { class: 'latin' }, ` ${q.latin}`) : null),
              h('strong', {}, solutionText(q)))
          )
        )
      )
    );
    window.scrollTo(0, 0);
  }

  function onKey(event) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target.matches('input, select')) return;
    if (/^[1-9]$/.test(event.key)) root.querySelector(`[data-option="${event.key}"]`)?.click();
    // Enter auf einem fokussierten Button löst ihn ohnehin aus.
    else if (event.key === 'Enter' && nextButton && !event.target.closest('button, a')) advance();
  }
  window.addEventListener('keydown', onKey);

  begin(newQuestions());

  return {
    node: root,
    cleanup() {
      stopped = true;
      document.body.classList.remove('in-session');
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    }
  };
}
